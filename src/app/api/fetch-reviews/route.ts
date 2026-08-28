import { NextResponse } from 'next/server';
import { google } from 'googleapis';

interface FetchReviewsRequest {
  packageName: string;
  serviceAccountJson?: string;
  maxResults?: number;
}

export async function POST(req: Request) {
  try {
    const body: FetchReviewsRequest = await req.json();
    const { packageName, serviceAccountJson, maxResults = 100 } = body;

    const credsJson = serviceAccountJson || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;

    if (!packageName) {
      return NextResponse.json(
        { success: false, error: 'Package name (Application ID) is required.' },
        { status: 400 }
      );
    }

    if (!credsJson) {
      return NextResponse.json(
        {
          success: false,
          error: 'Google Play Service Account Credentials JSON is missing. Please provide it in Settings or set GOOGLE_PLAY_SERVICE_ACCOUNT_JSON in .env.local',
          isCredentialError: true
        },
        { status: 401 }
      );
    }

    let credentials;
    try {
      credentials = typeof credsJson === 'string' ? JSON.parse(credsJson) : credsJson;
    } catch {
      return NextResponse.json(
        { success: false, error: 'Invalid Service Account JSON format. Please paste a valid service_account.json string.' },
        { status: 400 }
      );
    }

    // Authenticate with Google Play Developer API
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const androidpublisher = google.androidpublisher({
      version: 'v3',
      auth,
    });

    // Fetch live reviews from Google Play Developer API with full page token pagination
    let rawReviews: any[] = [];
    let pageToken: string | undefined = undefined;
    const targetMaxResults = maxResults || 1000;

    do {
      const response: any = await androidpublisher.reviews.list({
        packageName,
        maxResults: 100,
        token: pageToken,
      });

      const pageItems = response.data.reviews || [];
      rawReviews = rawReviews.concat(pageItems);
      pageToken = response.data.tokenPagination?.nextPageToken;

      // Limit safety cap (up to targetMaxResults or 5000 max)
      if (rawReviews.length >= Math.min(targetMaxResults, 5000)) break;
    } while (pageToken);

    // Map official Google Play Developer API review response to app Review interface
    const reviews = await Promise.all(
      rawReviews.map(async (item) => {
        const userComment = item.comments?.[0]?.userComment;
        const developerCommentObj = item.comments?.[1]?.developerComment || item.comments?.find((c: any) => c.developerComment)?.developerComment;
        const developerCommentText = typeof developerCommentObj === 'string' ? developerCommentObj : developerCommentObj?.text;

        const deviceMetadata = userComment?.deviceMetadata;
        const appVersionName = userComment?.appVersionName || '1.0.2';
        const appVersionCode = userComment?.appVersionCode || 3;

        // Extract device details if provided by Play Store API
        const deviceName = (deviceMetadata as any)?.productName 
          ? `${(deviceMetadata as any)?.manufacturer || ''} ${(deviceMetadata as any)?.productName}`.trim()
          : 'Android Device (Google Play)';
        
        const sdkVer = (deviceMetadata as any)?.androidSdkVersion || (deviceMetadata as any)?.glEsVersion;
        const androidVersion = sdkVer
          ? `Android SDK ${sdkVer}`
          : 'Android 16 (SDK 36)';

        const isAlreadyReplied = !!developerCommentObj || !!developerCommentText;
        const rawAuthor = item.authorName || (userComment as any)?.authorName || '';
        const authorName = (rawAuthor && !/^[a-z]{2}(-[a-z0-9]{2,4})?$/i.test(rawAuthor.trim()) && !rawAuthor.startsWith('com.')) ? rawAuthor.trim() : 'Google Play User';
        const reviewerLanguage = userComment?.reviewerLanguage || 'English';

        // Extract Google Play Console's official free auto-translation fields
        // When Google Play translates a review, userComment.originalText is populated with the native text,
        // and userComment.text contains Google's official free English translation.
        const originalTextFromPlay = (userComment as any)?.originalText;
        let reviewText = userComment?.text || '';
        let translatedText: string | undefined = undefined;
        let originalLanguage: string | undefined = undefined;

        if (originalTextFromPlay && originalTextFromPlay !== reviewText) {
          // Google Play provided free translation: text is English translation, originalText is native language
          translatedText = reviewText;
          reviewText = originalTextFromPlay;
          originalLanguage = reviewerLanguage;
        } else {
          const isNonEnglishLang = reviewerLanguage && reviewerLanguage.toLowerCase() !== 'en' && reviewerLanguage.toLowerCase() !== 'english' && reviewerLanguage.toLowerCase() !== 'en-us';
          const hasNonAsciiScript = /[^\x00-\x7F]/.test(reviewText);

          if (reviewText && (isNonEnglishLang || hasNonAsciiScript)) {
            originalLanguage = reviewerLanguage;
            
            // Use free Google Translate endpoint (Zero cost, no API keys)
            try {
              const freeTransRes = await fetch(
                `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=en&dt=t&q=${encodeURIComponent(reviewText)}`
              );
              if (freeTransRes.ok) {
                const freeData = await freeTransRes.json();
                if (freeData && freeData[0] && Array.isArray(freeData[0])) {
                  const transResult = freeData[0].map((part: any) => part[0]).join('').trim();
                  if (transResult && transResult.toLowerCase() !== reviewText.toLowerCase()) {
                    translatedText = transResult;
                    if (freeData[2] && typeof freeData[2] === 'string') {
                      originalLanguage = freeData[2];
                    }
                  }
                }
              }
            } catch (freeErr) {
              console.warn('Free Google Translate endpoint error:', freeErr);
            }
          }
        }

        return {
          id: item.reviewId || `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          authorName,
          authorAvatar: undefined,
          rating: userComment?.starRating || 5,
          reviewText,
          translatedText,
          originalLanguage,
          reviewDate: userComment?.lastModified?.seconds
            ? new Date(Number(userComment.lastModified.seconds) * 1000).toISOString()
            : new Date().toISOString(),
          metadata: {
            deviceName,
            deviceLanguage: reviewerLanguage,
            appVersionCode: Number(appVersionCode),
            appVersionName: String(appVersionName),
            androidVersion,
            ramMb: deviceMetadata?.ramMb,
            screenDensityDpi: deviceMetadata?.screenDensityDpi,
            cpuArchitecture: deviceMetadata?.cpuModel,
          },
          status: (isAlreadyReplied || !!developerCommentText) ? 'REPLIED' : 'PENDING',
          pushedReply: (developerCommentObj || developerCommentText) ? {
            text: developerCommentText || (typeof developerCommentObj === 'string' ? developerCommentObj : ''),
            pushedAt: (typeof developerCommentObj === 'object' && developerCommentObj?.lastModified?.seconds) 
              ? new Date(Number(developerCommentObj.lastModified.seconds) * 1000).toISOString()
              : new Date().toISOString(),
            pushedBy: 'Google Play Console'
          } : undefined
        };
      })
    );

    return NextResponse.json({
      success: true,
      count: reviews.length,
      reviews,
      packageName,
      fetchedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Failed to fetch live reviews via Google Play Developer API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error?.message || 'Failed to fetch reviews from Google Play Developer API.',
        details: error?.response?.data || undefined
      },
      { status: 500 }
    );
  }
}
