import { NextResponse } from 'next/server';
import { google } from 'googleapis';

interface PushReplyRequest {
  reviewId: string;
  replyText: string;
  packageName: string;
  serviceAccountJson?: string;
}

export async function POST(req: Request) {
  try {
    const body: PushReplyRequest = await req.json();
    const { reviewId, replyText, packageName, serviceAccountJson } = body;

    if (!reviewId || !replyText) {
      return NextResponse.json(
        { success: false, error: 'Review ID and Reply Text are required' },
        { status: 400 }
      );
    }

    if (replyText.length > 350) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Push failed: Reply is ${replyText.length} characters long, which exceeds Google Play's 350-character limit. Please shorten your reply.`,
          isTooLongError: true
        },
        { status: 400 }
      );
    }

    if (reviewId.startsWith('rev-')) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot push via API: Review ID "${reviewId}" is a fallback local ID generated from a CSV report that lacks an official Play Console API Review ID. Google Play API requires official Review IDs (e.g. "gp:AOqp..."). Use "Fetch Live Reviews" to pull live reviews with API IDs.`,
          isSyntheticIdError: true
        },
        { status: 400 }
      );
    }

    if (!packageName) {
      return NextResponse.json(
        { success: false, error: 'Package Name (App ID) is required' },
        { status: 400 }
      );
    }

    const credsJson = serviceAccountJson || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;

    if (!credsJson) {
      return NextResponse.json(
        {
          success: false,
          error: 'Google Play Service Account JSON credentials are required to push replies to Google Play Store.',
          isCredentialError: true
        },
        { status: 401 }
      );
    }

    let credentials;
    try {
      credentials = typeof credsJson === 'string' ? JSON.parse(credsJson) : credsJson;
    } catch (e) {
      return NextResponse.json(
        { success: false, error: 'Invalid Service Account JSON format.' },
        { status: 400 }
      );
    }

    // Authenticate with Google Play Developer API using Service Account
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const androidpublisher = google.androidpublisher({
      version: 'v3',
      auth,
    });

    // Execute official reply push call to Google Play Store Console
    const response = await androidpublisher.reviews.reply({
      packageName,
      reviewId,
      requestBody: {
        replyText,
      },
    });

    const resultText = response.data.replyRecord?.replyText || replyText;

    return NextResponse.json({
      success: true,
      pushedAt: new Date().toISOString(),
      pushedReply: resultText,
      reviewId,
      packageName,
      message: 'Successfully pushed developer reply to Google Play Store console!'
    });
  } catch (error: any) {
    console.error('Error pushing reply to Play Store API:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error?.message || 'Failed to push reply to Google Play Store API.',
        details: error?.response?.data || undefined
      },
      { status: 500 }
    );
  }
}
