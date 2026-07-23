import React, { useState } from 'react';
import { Key, Sliders, Check, ShieldCheck, HelpCircle } from 'lucide-react';
import { PlayStoreConfig } from '@/types/playstore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface SettingsTabProps {
  config: PlayStoreConfig;
  onUpdateConfig: (newConfig: Partial<PlayStoreConfig>) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({ config, onUpdateConfig }) => {
  const [apiKeyInput, setApiKeyInput] = useState(config.geminiApiKey);
  const [modelInput, setModelInput] = useState(config.geminiModel || '');
  const [packageNameInput, setPackageNameInput] = useState(config.packageName);
  const [serviceAccountInput, setServiceAccountInput] = useState(config.serviceAccountJson || '');
  const [storageBucketInput, setStorageBucketInput] = useState(config.storageBucketUri || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<{ name: string; displayName: string }[]>([]);
  const [modelFetchStatus, setModelFetchStatus] = useState<string | null>(null);

  const [isDetectingApps, setIsDetectingApps] = useState(false);
  const [detectedApps, setDetectedApps] = useState<{ packageName: string; title?: string }[]>([]);
  const [detectStatus, setDetectStatus] = useState<string | null>(null);

  const handleFetchModels = async () => {
    if (!apiKeyInput.trim()) {
      setModelFetchStatus('Please enter your Gemini API Key first.');
      return;
    }

    setIsFetchingModels(true);
    setModelFetchStatus('Fetching live available models from Google AI Studio...');

    try {
      const res = await fetch('/api/list-models', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: apiKeyInput })
      });

      const data = await res.json();
      if (data.success && data.models && data.models.length > 0) {
        setFetchedModels(data.models);
        if (!data.models.some((m: any) => m.name === modelInput)) {
          setModelInput(data.models[0].name);
        }
        setModelFetchStatus(`Successfully fetched ${data.models.length} active Gemini models!`);
      } else {
        setModelFetchStatus(data.error || 'No models returned from API.');
      }
    } catch (err) {
      setModelFetchStatus('Error connecting to Gemini API.');
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({ 
      geminiApiKey: apiKeyInput,
      geminiModel: modelInput,
      packageName: packageNameInput,
      serviceAccountJson: serviceAccountInput,
      storageBucketUri: storageBucketInput
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleDetectApps = async () => {
    if (!serviceAccountInput.trim()) {
      setDetectStatus('Please paste your Service Account JSON credentials first.');
      return;
    }

    setIsDetectingApps(true);
    setDetectStatus('Fetching authorized apps from Google Play Console...');

    try {
      const res = await fetch('/api/list-apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceAccountJson: serviceAccountInput })
      });

      const data = await res.json();
      if (data.success && data.apps && data.apps.length > 0) {
        setDetectedApps(data.apps);
        setDetectStatus(`Found ${data.apps.length} app(s) authorized for your account!`);
      } else {
        setDetectStatus('No apps listed via API. Please type your Application Package Name manually or verify Google Play Console permissions.');
      }
    } catch (err) {
      setDetectStatus('Error fetching apps list.');
    } finally {
      setIsDetectingApps(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* App Package Configuration */}
      <Card>
        <CardHeader className="p-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-muted text-foreground border border-border">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-sm font-semibold">Play Store App Package & Service Account Credentials</CardTitle>
              <CardDescription className="text-xs">Configure your Android Application ID and Service Account JSON for Google Play API.</CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-6 pb-6">
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  Google Cloud Service Account Credentials (JSON)
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground gap-1">
                      <HelpCircle className="w-3 h-3 text-sky-400" /> How to get JSON
                    </Button>
                  } />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Key className="w-4 h-4 text-emerald-500" /> Getting Google Play Service Account JSON
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to create service account credentials with permissions to read reviews & post replies:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Go to <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Cloud Console</a> and create or select your project.</li>
                      <li>Enable <strong>Google Play Android Developer API</strong> under <em>APIs & Services &gt; Library</em>.</li>
                      <li>Go to <em>APIs & Services &gt; Credentials</em>, click <strong>Create Credentials &gt; Service Account</strong>.</li>
                      <li>Under the service account's <strong>Keys</strong> tab, click <strong>Add Key &gt; Create new key (JSON)</strong> and download the file.</li>
                      <li>In <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Play Console</a> under <strong>Users & permissions</strong>, invite the service account email with <strong>Reply to reviews</strong> permission.</li>
                      <li>Paste the downloaded JSON file content into this field.</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <textarea
                rows={5}
                value={serviceAccountInput}
                onChange={(e) => setServiceAccountInput(e.target.value)}
                placeholder='Paste content of your service_account.json here (e.g. {"type": "service_account", ...})'
                className="w-full font-mono text-[11px] p-3 rounded-md bg-muted/30 border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
              />
              <div className="flex items-center justify-between mt-1.5">
                <p className="text-[11px] text-muted-foreground">
                  Required for fetching live reviews and pushing official replies.
                </p>
                <Button 
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDetectApps}
                  disabled={isDetectingApps}
                  className="h-7 text-xs gap-1"
                >
                  <Key className="w-3 h-3 text-emerald-400" />
                  {isDetectingApps ? 'Detecting Apps...' : 'Auto-Detect Apps'}
                </Button>
              </div>

              {detectStatus && (
                <p className="text-[11px] text-amber-400 mt-1.5 font-medium">{detectStatus}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  Play Console Cloud Storage Bucket URI (Copy Storage URI)
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground gap-1">
                      <HelpCircle className="w-3 h-3 text-sky-400" /> How to get Storage URI
                    </Button>
                  } />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-sky-400" /> Copying Play Console Storage URI
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Google Play Console automatically exports reports into a Cloud Storage bucket:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Go to <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Play Console</a> and select your app.</li>
                      <li>In the left sidebar, click <strong>Download reports</strong> &gt; <strong>Reviews</strong>.</li>
                      <li>Click the <strong>Copy Cloud Storage URI</strong> button (e.g. <code className="font-mono text-[11px] bg-muted px-1 rounded">gs://pubsite_prod_rev_.../reviews/</code>).</li>
                      <li>Paste the URI into this field. Your app will automatically fetch historical review CSVs directly from Google Cloud Storage!</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <Input
                type="text"
                value={storageBucketInput}
                onChange={(e) => setStorageBucketInput(e.target.value)}
                placeholder="gs://pubsite_prod_rev_123456789/reviews/"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Allows automated one-click syncing of all historical monthly review CSV reports from your Google Cloud Storage bucket.
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-foreground block mb-1.5">
                Application Package Name (App ID)
              </label>

              {detectedApps.length > 0 ? (
                <div className="space-y-2">
                  <select
                    value={packageNameInput}
                    onChange={(e) => setPackageNameInput(e.target.value)}
                    className="w-full h-9 font-mono text-xs p-2 rounded-md bg-background border border-input text-foreground focus:outline-none"
                  >
                    {detectedApps.map((app) => (
                      <option key={app.packageName} value={app.packageName}>
                        {app.title ? `${app.title} (${app.packageName})` : app.packageName}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-emerald-400 font-medium">
                    ✓ Select your app from the detected Play Console applications above.
                  </p>
                </div>
              ) : (
                <Input
                  type="text"
                  value={packageNameInput}
                  onChange={(e) => setPackageNameInput(e.target.value)}
                  placeholder="com.example.myapp"
                  className="font-mono text-xs"
                />
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  Gemini API Key
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-foreground gap-1">
                      <HelpCircle className="w-3 h-3 text-sky-400" /> How to get API Key
                    </Button>
                  } />
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-sky-400" /> Getting Your Gemini API Key
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to generate a free Gemini API key:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google AI Studio</a>.</li>
                      <li>Sign in with your Google account.</li>
                      <li>Click <strong>Create API Key</strong>.</li>
                      <li>Copy the key and paste it into the <em>Gemini API Key</em> input field.</li>
                      <li>Click <strong>Fetch Available Models</strong> to discover active Gemini models (`gemini-2.0-flash`, `gemini-1.5-pro`, etc.).</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <Input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="AIzaSy..."
                className="font-mono text-xs"
              />
              <div className="flex items-center justify-between mt-1.5">
                <p className="text-[11px] text-muted-foreground">
                  Optional. Enter your key and fetch available models.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleFetchModels}
                  disabled={isFetchingModels}
                  className="h-7 text-xs gap-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-sky-400" />
                  {isFetchingModels ? 'Fetching Models...' : 'Fetch Available Models'}
                </Button>
              </div>

              {modelFetchStatus && (
                <p className="text-[11px] text-amber-400 mt-1 font-medium">{modelFetchStatus}</p>
              )}
            </div>

            {fetchedModels.length > 0 && (
              <div>
                <label className="text-xs font-medium text-foreground block mb-1.5">
                  Select Gemini AI Model ({fetchedModels.length} Models Available)
                </label>
                <select
                  value={modelInput}
                  onChange={(e) => setModelInput(e.target.value)}
                  className="w-full h-9 font-mono text-xs p-2 rounded-md bg-background border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {fetchedModels.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.displayName || m.name} ({m.name})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-emerald-400 mt-1.5 font-medium">
                  ✓ Select your preferred model to generate review responses.
                </p>
              </div>
            )}

            <div className="flex items-center justify-between pt-1">
              {savedSuccess ? (
                <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium">
                  <Check className="w-4 h-4" /> Settings Saved Successfully
                </span>
              ) : <span />}

              <Button type="submit" size="sm">
                Save Credentials
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
