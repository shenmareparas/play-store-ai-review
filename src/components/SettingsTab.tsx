import React, { useState, useRef } from 'react';
import { 
  Key, 
  Sliders, 
  Check, 
  ShieldCheck, 
  HelpCircle, 
  Sparkles, 
  RotateCcw, 
  FileText, 
  Plus, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  Package, 
  Cpu, 
  HardDrive, 
  Terminal 
} from 'lucide-react';
import { PlayStoreConfig } from '@/types/playstore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

const DEFAULT_PROMPT = `You are a professional Mobile App Support & Developer Relations representative responding to Google Play Store reviews for our Android Application.

CONTEXT & USER DETAILS:
- User Name: {{authorName}}
- User Rating: {{rating}} out of 5 Stars
- User Review Content: "{{reviewText}}"

USER DEVICE & ENVIRONMENT SPECIFICATIONS:
- Device Model: {{deviceName}}
- Device Language: {{deviceLanguage}}
- Installed App Version Name: {{appVersionName}}
- Installed App Version Code: {{appVersionCode}}
- Latest Release App Version: {{latestAppVersionName}}
- Android Operating System Version: {{androidVersion}}

RECENT APP RELEASE NOTES & BUG FIX HISTORY:
{{activePatchNotesText}}

INSTRUCTIONS FOR GENERATING THE RESPONSE:
1. Desired Tone: {{replyTone}}.
2. Always address the user politely by name ({{authorName}}) if natural.
3. Do NOT mention specific device names (e.g. Redmi, Galaxy, Pixel), device models, Android OS versions, app version numbers, or build numbers in the response text.
4. Keep the reply concise, professional, warm, and helpful (typically 2-4 sentences max, ideal for Play Store developer reply limits).
5. Do NOT include markdown headers or bullet points; write in natural paragraph text for a Play Store response.
6. If the user reports bugs, lag, or performance issues while running an older app version than the latest available release in patch notes, explicitly advise them to update their app to the latest release on Google Play.

Generate the developer response now:`;

const PLACEHOLDERS = [
  { name: '{{authorName}}', desc: 'Reviewer name' },
  { name: '{{rating}}', desc: 'Star rating (1-5)' },
  { name: '{{reviewText}}', desc: 'Review text body' },
  { name: '{{replyTone}}', desc: 'Selected reply tone' },
  { name: '{{deviceName}}', desc: 'Device model' },
  { name: '{{deviceLanguage}}', desc: 'Device language' },
  { name: '{{appVersionName}}', desc: 'User app version' },
  { name: '{{appVersionCode}}', desc: 'User build code' },
  { name: '{{latestAppVersionName}}', desc: 'Latest release version' },
  { name: '{{latestAppVersionCode}}', desc: 'Latest build code' },
  { name: '{{androidVersion}}', desc: 'Android OS / SDK' },
  { name: '{{activePatchNotesText}}', desc: 'Changelogs & fixes' },
];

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
  const [customPromptInput, setCustomPromptInput] = useState(config.customSystemPrompt || '');
  
  const [showApiKey, setShowApiKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [insertedNotice, setInsertedNotice] = useState<string | null>(null);

  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<{ name: string; displayName: string }[]>([]);
  const [modelFetchStatus, setModelFetchStatus] = useState<string | null>(null);

  const [isDetectingApps, setIsDetectingApps] = useState(false);
  const [detectedApps, setDetectedApps] = useState<{ packageName: string; title?: string }[]>([]);
  const [detectStatus, setDetectStatus] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleInsertPlaceholder = (placeholderTag: string) => {
    const textarea = textareaRef.current;
    if (!textarea) {
      setCustomPromptInput(prev => (prev ? `${prev} ${placeholderTag}` : placeholderTag));
      setInsertedNotice(`Inserted ${placeholderTag}`);
      setTimeout(() => setInsertedNotice(null), 2200);
      return;
    }

    const start = textarea.selectionStart ?? customPromptInput.length;
    const end = textarea.selectionEnd ?? customPromptInput.length;
    const text = customPromptInput;

    const newText = text.substring(0, start) + placeholderTag + text.substring(end);
    setCustomPromptInput(newText);

    setTimeout(() => {
      textarea.focus();
      textarea.selectionStart = textarea.selectionEnd = start + placeholderTag.length;
    }, 0);

    setInsertedNotice(`Inserted ${placeholderTag} into system prompt!`);
    setTimeout(() => setInsertedNotice(null), 2200);
  };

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
      storageBucketUri: storageBucketInput,
      customSystemPrompt: customPromptInput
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

  const hasCredentials = !!serviceAccountInput.trim();
  const hasGeminiKey = !!apiKeyInput.trim();

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      {/* Top Status & Metrics Hero Banner */}
      <div className="p-5 rounded-2xl bg-gradient-to-r from-card via-card/90 to-card/70 border border-border/80 shadow-md backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400" /> System Settings & AI Configuration
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage Google Play Developer API credentials, Cloud Storage buckets, Gemini AI models, and custom system prompts.
          </p>
        </div>

        {/* Quick Connection Status Badges */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <Badge variant="outline" className={`gap-1.5 px-3 py-1 font-medium ${hasCredentials ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'}`}>
            <ShieldCheck className="w-3.5 h-3.5" />
            {hasCredentials ? 'Play API Ready' : 'API Json Missing'}
          </Badge>

          <Badge variant="outline" className={`gap-1.5 px-3 py-1 font-medium ${hasGeminiKey ? 'bg-purple-500/10 text-purple-400 border-purple-500/30' : 'bg-slate-500/10 text-slate-400 border-slate-500/30'}`}>
            <Cpu className="w-3.5 h-3.5" />
            {hasGeminiKey ? (modelInput || config.geminiModel || 'Gemini AI Active') : 'Smart Rule Engine'}
          </Badge>

          <Badge variant="outline" className="gap-1.5 bg-sky-500/10 text-sky-400 border-sky-500/30 px-3 py-1 font-mono text-[11px]">
            <Package className="w-3.5 h-3.5" />
            {packageNameInput || 'No Package Set'}
          </Badge>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Play Console Credentials & App Package */}
        <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-all duration-300 overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
            <div className="shrink-0 p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">Google Play Store & Service Account Credentials</h3>
              <p className="text-xs text-muted-foreground">
                Connect your Android application ID, Service Account JSON key, and Play Console Cloud Storage URI.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {/* Service Account JSON */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-emerald-400" />
                  Google Cloud Service Account Credentials (JSON)
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px] text-sky-400 hover:text-sky-300 gap-1 font-medium">
                      <HelpCircle className="w-3.5 h-3.5" /> How to get JSON
                    </Button>
                  } />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Key className="w-4 h-4 text-emerald-500" /> Getting Google Play Service Account JSON
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to generate Service Account credentials for fetching live reviews and pushing developer responses:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Go to <a href="https://console.cloud.google.com/" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Cloud Console</a> and select your project.</li>
                      <li>Enable <strong>Google Play Android Developer API</strong> under <em>APIs & Services &gt; Library</em>.</li>
                      <li>Go to <em>APIs & Services &gt; Credentials</em>, click <strong>Create Credentials &gt; Service Account</strong>.</li>
                      <li>Under the service account's <strong>Keys</strong> tab, click <strong>Add Key &gt; Create new key (JSON)</strong> and download the file.</li>
                      <li>In <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Play Console</a> under <strong>Users & permissions</strong>, invite the service account email with <strong>Reply to reviews</strong> permission.</li>
                      <li>Paste the downloaded JSON string into this field or set <code className="font-mono text-[11px] bg-muted px-1 rounded">GOOGLE_PLAY_SERVICE_ACCOUNT_JSON</code> in .env.local.</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <textarea
                rows={5}
                value={serviceAccountInput}
                onChange={(e) => setServiceAccountInput(e.target.value)}
                placeholder='Paste service account JSON key (e.g. {"type": "service_account", "project_id": "..."})'
                className="w-full font-mono text-[11px] p-3.5 rounded-xl bg-background/80 border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring leading-relaxed"
              />
              
              <div className="flex items-center justify-between mt-2">
                <p className="text-[11px] text-muted-foreground">
                  Required for live review fetching, track patch notes, and official reply pushes.
                </p>
                <Button 
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDetectApps}
                  disabled={isDetectingApps}
                  className="h-7 text-xs gap-1.5 font-medium border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10"
                >
                  <Key className="w-3.5 h-3.5" />
                  {isDetectingApps ? 'Detecting Apps...' : 'Auto-Detect Authorized Apps'}
                </Button>
              </div>

              {detectStatus && (
                <p className="text-[11px] text-amber-400 mt-1.5 font-medium font-mono">{detectStatus}</p>
              )}
            </div>

            {/* Application Package Name */}
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1.5">
                Application Package Name (Android App ID)
              </label>

              {detectedApps.length > 0 ? (
                <div className="space-y-2">
                  <select
                    value={packageNameInput}
                    onChange={(e) => setPackageNameInput(e.target.value)}
                    className="w-full h-9 font-mono text-xs p-2 rounded-xl bg-background border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {detectedApps.map((app) => (
                      <option key={app.packageName} value={app.packageName}>
                        {app.title ? `${app.title} (${app.packageName})` : app.packageName}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected from authorized Play Console applications.
                  </p>
                </div>
              ) : (
                <Input
                  type="text"
                  value={packageNameInput}
                  onChange={(e) => setPackageNameInput(e.target.value)}
                  placeholder="com.example.myapp"
                  className="font-mono text-xs h-9 rounded-xl bg-background/80"
                />
              )}
            </div>

            {/* Storage Bucket URI */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-sky-400" />
                  Play Console Cloud Storage Bucket URI
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px] text-sky-400 hover:text-sky-300 gap-1 font-medium">
                      <HelpCircle className="w-3.5 h-3.5" /> How to get URI
                    </Button>
                  } />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <HardDrive className="w-4 h-4 text-sky-400" /> Copying Play Console Storage URI
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Google Play Console automatically exports reports into a Cloud Storage bucket:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Go to <a href="https://play.google.com/console" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google Play Console</a> and select your app.</li>
                      <li>In the left sidebar, click <strong>Download reports</strong> &gt; <strong>Reviews</strong>.</li>
                      <li>Click <strong>Copy Cloud Storage URI</strong> (e.g. <code className="font-mono text-[11px] bg-muted px-1 rounded">gs://pubsite_prod_rev_0123456789/reviews/</code>).</li>
                      <li>Paste into this field. Sync Cloud Storage will automatically pull all historical monthly CSV review reports!</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <Input
                type="text"
                value={storageBucketInput}
                onChange={(e) => setStorageBucketInput(e.target.value)}
                placeholder="gs://pubsite_prod_rev_0123456789/reviews/"
                className="font-mono text-xs h-9 rounded-xl bg-background/80"
              />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Allows automated one-click syncing of all historical monthly review CSV reports directly from your Google Cloud Storage bucket.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Gemini AI Engine Configuration */}
        <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-all duration-300 overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
            <div className="shrink-0 p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">Gemini AI Engine & Model Discovery</h3>
              <p className="text-xs text-muted-foreground">
                Configure your Google AI Studio key, discover live models, and select your preferred LLM.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  Gemini API Key
                </label>
                <Dialog>
                  <DialogTrigger render={
                    <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px] text-purple-400 hover:text-purple-300 gap-1 font-medium">
                      <HelpCircle className="w-3.5 h-3.5" /> How to get API Key
                    </Button>
                  } />
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-purple-400" /> Getting Your Gemini API Key
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to generate a free Gemini API key:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>Visit <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-blue-500 underline font-medium">Google AI Studio</a>.</li>
                      <li>Sign in with your Google account.</li>
                      <li>Click <strong>Create API Key</strong>.</li>
                      <li>Paste the key into the input field or set <code className="font-mono text-[11px] bg-muted px-1 rounded">GEMINI_API_KEY</code> in .env.local.</li>
                      <li>Click <strong>Fetch Available Models</strong> to discover active Gemini models.</li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="relative">
                <Input
                  type={showApiKey ? "text" : "password"}
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder="AIzaSy..."
                  className="font-mono text-xs h-9 rounded-xl pr-10 bg-background/80"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                  title={showApiKey ? "Hide Key" : "Show Key"}
                >
                  {showApiKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="flex items-center justify-between mt-2">
                <p className="text-[11px] text-muted-foreground">
                  Optional. Powers live AI review generation using your selected Gemini model.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleFetchModels}
                  disabled={isFetchingModels}
                  className="h-7 text-xs gap-1.5 font-medium border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  {isFetchingModels ? 'Fetching Models...' : 'Fetch Available Models'}
                </Button>
              </div>

              {modelFetchStatus && (
                <p className="text-[11px] text-amber-400 mt-1.5 font-medium font-mono">{modelFetchStatus}</p>
              )}
            </div>

            {fetchedModels.length > 0 && (
              <div className="pt-1">
                <label className="text-xs font-semibold text-foreground block mb-1.5">
                  Select Gemini AI Model ({fetchedModels.length} Models Available)
                </label>
                <select
                  value={modelInput}
                  onChange={(e) => setModelInput(e.target.value)}
                  className="w-full h-9 font-mono text-xs p-2 rounded-xl bg-background border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  {fetchedModels.map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.displayName || m.name} ({m.name})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-emerald-400 mt-1.5 font-medium flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Selected model will be used for reply generation.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: AI System Prompt & Interactive Click-to-Insert Placeholders */}
        <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-all duration-300 overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
            <div className="shrink-0 p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">Gemini AI System Prompt Configuration</h3>
              <p className="text-xs text-muted-foreground">
                Customize the instruction prompt sent to Gemini for review responses, or set via <code className="font-mono text-[11px] bg-muted px-1 rounded">GEMINI_SYSTEM_PROMPT</code> in .env.local.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-amber-400" />
                    AI System Prompt
                  </label>

                  {insertedNotice && (
                    <span className="text-[11px] text-emerald-400 font-mono font-medium animate-in fade-in slide-in-from-left-2 duration-200">
                      ✓ {insertedNotice}
                    </span>
                  )}
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setCustomPromptInput(DEFAULT_PROMPT)}
                  className="h-6 px-2 text-[11px] text-muted-foreground hover:text-amber-400 gap-1 font-medium"
                >
                  <RotateCcw className="w-3 h-3 text-amber-400" /> Reset to Default Prompt
                </Button>
              </div>

              <textarea
                ref={textareaRef}
                rows={10}
                value={customPromptInput}
                onChange={(e) => setCustomPromptInput(e.target.value)}
                placeholder={DEFAULT_PROMPT}
                className="w-full font-mono text-[11px] p-4 rounded-xl bg-background/80 border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring leading-relaxed shadow-2xs"
              />

              {/* Interactive Click-to-Insert Placeholders Grid */}
              <div className="mt-3 p-4 rounded-2xl bg-muted/20 border border-border/50 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="text-[11px] font-bold text-foreground flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-sky-400" />
                    Available Placeholders (Click any tag to insert at cursor position):
                  </div>
                  <span className="text-[10px] text-muted-foreground font-mono">
                    {PLACEHOLDERS.length} Available Tokens
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {PLACEHOLDERS.map((tag) => (
                    <button
                      type="button"
                      key={tag.name}
                      onClick={() => handleInsertPlaceholder(tag.name)}
                      className="group flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-lg bg-sky-500/10 hover:bg-sky-500/20 border border-sky-500/25 hover:border-sky-500/40 text-sky-400 hover:text-sky-300 transition-all duration-200 shadow-2xs active:scale-95 cursor-pointer"
                      title={`Click to insert ${tag.name} into prompt`}
                    >
                      <Plus className="w-3 h-3 text-sky-400 group-hover:scale-125 transition-transform" />
                      <span className="font-semibold">{tag.name}</span>
                      <span className="text-[10px] opacity-70 font-sans">({tag.desc})</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Save Actions Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-border/40">
              <div className="flex items-center gap-2">
                {savedSuccess ? (
                  <span className="text-xs text-emerald-400 flex items-center gap-1.5 font-medium animate-in fade-in duration-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" /> All Settings Saved & Persisted!
                  </span>
                ) : (
                  <span className="text-[11px] text-muted-foreground font-mono">
                    Settings persist across sessions in browser localStorage.
                  </span>
                )}
              </div>

              <Button type="submit" size="sm" className="h-9 px-5 gap-2 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs">
                <Check className="w-4 h-4" />
                Save Settings
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};
