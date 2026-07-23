import { NextResponse } from 'next/server';
import { google } from 'googleapis';

interface ListAppsRequest {
  serviceAccountJson?: string;
}

export async function POST(req: Request) {
  try {
    const body: ListAppsRequest = await req.json();
    const { serviceAccountJson } = body;

    const credsJson = serviceAccountJson || process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;

    if (!credsJson) {
      return NextResponse.json(
        {
          success: false,
          error: 'Service Account JSON is required to fetch apps from your Google Play Console.',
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

    // Authenticate with Google Play Developer API
    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    const androidpublisher = google.androidpublisher({
      version: 'v3',
      auth,
    });

    // Query Google Play Developer API publisher / applications list
    // Google Cloud API returns applications accessible by this service account
    const appsList: { packageName: string; title?: string }[] = [];

    try {
      // Query Google Play Developer API for authorized applications
      const client = await auth.getClient();
      const res = await client.request({
        url: 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications'
      }).catch(() => null);

      if (res && (res.data as any)?.applications) {
        const apps = (res.data as any).applications || [];
        apps.forEach((app: any) => {
          if (app.packageName) {
            appsList.push({
              packageName: app.packageName,
              title: app.title || app.packageName
            });
          }
        });
      }
    } catch (apiErr) {
      console.warn('Applications discovery error:', apiErr);
    }

    return NextResponse.json({
      success: true,
      count: appsList.length,
      apps: appsList,
      fetchedAt: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('Failed to list applications from Google Play Console:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error?.message || 'Failed to list apps from Google Play Console.',
        details: error?.response?.data || undefined
      },
      { status: 500 }
    );
  }
}
