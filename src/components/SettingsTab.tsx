import React, { useState } from "react";
import {
  Key,
  Sliders,
  ShieldCheck,
  HelpCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Package,
  Cpu,
  HardDrive,
} from "lucide-react";
import { PlayStoreConfig } from "@/types/playstore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SystemPromptSettingsCard } from "./SystemPromptSettingsCard";

interface SettingsTabProps {
  config: PlayStoreConfig;
  onUpdateConfig: (newConfig: Partial<PlayStoreConfig>) => boolean;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  config,
  onUpdateConfig,
}) => {
  const [apiKeyInput, setApiKeyInput] = useState(config.geminiApiKey);
  const [modelInput, setModelInput] = useState(config.geminiModel || "");
  const [packageNameInput, setPackageNameInput] = useState(config.packageName);
  const [serviceAccountInput, setServiceAccountInput] = useState(
    config.serviceAccountJson || "",
  );
  const [storageBucketInput, setStorageBucketInput] = useState(
    config.storageBucketUri || "",
  );
  const [customPromptInput, setCustomPromptInput] = useState(
    config.customSystemPrompt || "",
  );

  const [showApiKey, setShowApiKey] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<
    { name: string; displayName: string }[]
  >([]);
  const [modelFetchStatus, setModelFetchStatus] = useState<string | null>(null);

  const [isDetectingApps, setIsDetectingApps] = useState(false);
  const [detectedApps, setDetectedApps] = useState<
    { packageName: string; title?: string }[]
  >([]);
  const [detectStatus, setDetectStatus] = useState<string | null>(null);

  const handleFetchModels = async () => {
    setIsFetchingModels(true);
    setModelFetchStatus(
      "Fetching live available models from Google AI Studio...",
    );

    try {
      const res = await fetch("/api/list-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKeyInput }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Error connecting to Gemini API." }));
        setModelFetchStatus(errData.error || "Error connecting to Gemini API.");
        return;
      }

      const data = await res.json();
      if (data.success && data.models && data.models.length > 0) {
        setFetchedModels(data.models);
        if (!data.models.some((m: { name: string }) => m.name === modelInput)) {
          setModelInput(data.models[0].name);
        }
        setModelFetchStatus(
          `Successfully fetched ${data.models.length} active Gemini models!`,
        );
      } else {
        setModelFetchStatus(data.error || "No models returned from API.");
      }
    } catch {
      setModelFetchStatus("Error connecting to Gemini API.");
    } finally {
      setIsFetchingModels(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const saved = onUpdateConfig({
      geminiApiKey: apiKeyInput,
      geminiModel: modelInput,
      packageName: packageNameInput,
      serviceAccountJson: serviceAccountInput,
      storageBucketUri: storageBucketInput,
      customSystemPrompt: customPromptInput,
    });
    setSavedSuccess(saved);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleDetectApps = async () => {
    setIsDetectingApps(true);
    setDetectStatus("Fetching authorized apps from Google Play Console...");

    try {
      const res = await fetch("/api/list-apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ serviceAccountJson: serviceAccountInput }),
      });

      if (!res.ok) {
        const errData = await res
          .json()
          .catch(() => ({ error: "Error fetching apps list." }));
        setDetectStatus(errData.error || "Error fetching apps list.");
        return;
      }

      const data = await res.json();
      if (data.success && data.apps && data.apps.length > 0) {
        setDetectedApps(data.apps);
        setDetectStatus(
          `Found ${data.apps.length} app(s) authorized for your account!`,
        );
      } else {
        setDetectStatus(
          "No apps listed via API. Please type your Application Package Name manually or verify Google Play Console permissions.",
        );
      }
    } catch {
      setDetectStatus("Error fetching apps list.");
    } finally {
      setIsDetectingApps(false);
    }
  };

  const [connection, setConnection] = useState("");
  async function checkAccess(bucket: boolean) {
    setConnection("Checking access…");
    try {
      const response = await fetch(
        bucket ? "/api/fetch-bucket-reviews" : "/api/fetch-reviews",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkOnly: true,
            packageName: packageNameInput.trim(),
            serviceAccountJson: serviceAccountInput,
            storageBucketUri: storageBucketInput,
          }),
        },
      );
      const data = await response.json();
      setConnection(
        response.ok && data.success
          ? bucket
            ? "Bucket listing verified"
            : "Review access verified for " + packageNameInput
          : (data.error || "Connection failed") +
              (bucket
                ? " Check the bucket URI and storage permissions."
                : " Check package name and Play Console permissions."),
      );
    } catch {
      setConnection("Network error. Check your connection and retry.");
    }
  }
  const hasCredentials = !!serviceAccountInput.trim();
  const hasGeminiKey = !!apiKeyInput.trim();

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      {/* Top Status & Metrics Hero Banner */}
      <div className="p-5 rounded-2xl bg-linear-to-r from-card via-card/90 to-card/70 border border-border/80 shadow-md backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sky-400" /> System Settings & AI
              Configuration
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Manage Google Play Developer API credentials, Cloud Storage buckets,
            Gemini AI models, and custom system prompts.
          </p>
        </div>

        {/* Quick Connection Status Badges */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <Badge
            variant="outline"
            className={`gap-1.5 px-3 py-1 font-medium ${hasCredentials ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30" : "bg-amber-500/10 text-amber-400 border-amber-500/30"}`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {hasCredentials
              ? "Play JSON entered"
              : "Server credentials or manual entry"}
          </Badge>

          <Badge
            variant="outline"
            className={`gap-1.5 px-3 py-1 font-medium ${hasGeminiKey ? "bg-purple-500/10 text-purple-400 border-purple-500/30" : "bg-slate-500/10 text-slate-400 border-slate-500/30"}`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {hasGeminiKey
              ? modelInput || config.geminiModel || "Gemini key entered"
              : "Server key or fallback"}
          </Badge>

          <Badge
            variant="outline"
            className="gap-1.5 bg-sky-500/10 text-sky-400 border-sky-500/30 px-3 py-1 font-mono text-[11px]"
          >
            <Package className="w-3.5 h-3.5" />
            {packageNameInput || "No Package Set"}
          </Badge>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className="row">
          <button
            className="control"
            type="button"
            disabled={connection === "Checking access…"}
            onClick={() => checkAccess(false)}
          >
            Test Play access
          </button>
          <button
            className="control"
            type="button"
            disabled={connection === "Checking access…"}
            onClick={() => checkAccess(true)}
          >
            Test Cloud Storage
          </button>
          <span role="status">{connection}</span>
        </div>
        {/* Section 1: Play Console Credentials & App Package */}
        <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-colors duration-300 overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
            <div className="shrink-0 p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">
                Google Play Store & Service Account Credentials
              </h3>
              <p className="text-xs text-muted-foreground">
                Connect your Android application ID, Service Account JSON key,
                and Play Console Cloud Storage URI.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            {/* Service Account JSON */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="service-account-json-input"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5 text-emerald-400" />
                  Google Cloud Service Account Credentials (JSON)
                </label>
                <Dialog>
                  <DialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[11px] text-sky-400 hover:text-sky-300 gap-1 font-medium"
                      >
                        <HelpCircle className="w-3.5 h-3.5" /> How to get JSON
                      </Button>
                    }
                  />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Key className="w-4 h-4 text-emerald-500" /> Getting
                        Google Play Service Account JSON
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to generate Service Account
                        credentials for fetching live reviews and pushing
                        developer responses:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>
                        Go to{" "}
                        <a
                          href="https://console.cloud.google.com/"
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-500 underline font-medium"
                        >
                          Google Cloud Console
                        </a>{" "}
                        and select your project.
                      </li>
                      <li>
                        Enable{" "}
                        <strong>Google Play Android Developer API</strong> under{" "}
                        <em>APIs & Services &gt; Library</em>.
                      </li>
                      <li>
                        Go to <em>APIs & Services &gt; Credentials</em>, click{" "}
                        <strong>Create Credentials &gt; Service Account</strong>
                        .
                      </li>
                      <li>
                        Under the service account&apos;s <strong>Keys</strong>{" "}
                        tab, click{" "}
                        <strong>Add Key &gt; Create new key (JSON)</strong> and
                        download the file.
                      </li>
                      <li>
                        In{" "}
                        <a
                          href="https://play.google.com/console"
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-500 underline font-medium"
                        >
                          Google Play Console
                        </a>{" "}
                        under <strong>Users & permissions</strong>, invite the
                        service account email with{" "}
                        <strong>Reply to reviews</strong> permission.
                      </li>
                      <li>
                        Paste the downloaded JSON string into this field or set{" "}
                        <code className="font-mono text-[11px] bg-muted px-1 rounded">
                          GOOGLE_PLAY_SERVICE_ACCOUNT_JSON
                        </code>{" "}
                        in .env.local.
                      </li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <textarea
                id="service-account-json-input"
                rows={5}
                value={serviceAccountInput}
                onChange={(e) => setServiceAccountInput(e.target.value)}
                placeholder='Paste service account JSON key (e.g. {"type": "service_account", "project_id": "..."})'
                className="w-full font-mono text-[11px] p-3.5 rounded-xl bg-background/80 border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring leading-relaxed"
              />

              <div className="flex items-center justify-between mt-2">
                <p className="text-[11px] text-muted-foreground">
                  Required for live review fetching, track patch notes, and
                  official reply pushes.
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
                  {isDetectingApps
                    ? "Detecting Apps..."
                    : "Auto-Detect Authorized Apps"}
                </Button>
              </div>

              {detectStatus && (
                <p className="text-[11px] text-amber-400 mt-1.5 font-medium font-mono">
                  {detectStatus}
                </p>
              )}
            </div>

            {/* Application Package Name */}
            <div>
              <label
                htmlFor="package-name-input"
                className="text-xs font-semibold text-foreground block mb-1.5 cursor-pointer"
              >
                Application Package Name (Android App ID)
              </label>

              {detectedApps.length > 0 ? (
                <div className="space-y-2">
                  <select
                    id="package-name-input"
                    aria-label="Application Package Name"
                    value={packageNameInput}
                    onChange={(e) => setPackageNameInput(e.target.value)}
                    className="w-full h-9 font-mono text-xs p-2 rounded-xl bg-background border border-input text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                  >
                    {detectedApps.map((app) => (
                      <option key={app.packageName} value={app.packageName}>
                        {app.title
                          ? `${app.title} (${app.packageName})`
                          : app.packageName}
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected from
                    authorized Play Console applications.
                  </p>
                </div>
              ) : (
                <Input
                  id="package-name-input"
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
                <label
                  htmlFor="storage-bucket-input"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
                >
                  <HardDrive className="w-3.5 h-3.5 text-sky-400" />
                  Play Console Cloud Storage Bucket URI
                </label>
                <Dialog>
                  <DialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[11px] text-sky-400 hover:text-sky-300 gap-1 font-medium"
                      >
                        <HelpCircle className="w-3.5 h-3.5" /> How to get URI
                      </Button>
                    }
                  />
                  <DialogContent className="max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <HardDrive className="w-4 h-4 text-sky-400" /> Copying
                        Play Console Storage URI
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Google Play Console automatically exports reports into a
                        Cloud Storage bucket:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>
                        Go to{" "}
                        <a
                          href="https://play.google.com/console"
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-500 underline font-medium"
                        >
                          Google Play Console
                        </a>{" "}
                        and select your app.
                      </li>
                      <li>
                        In the left sidebar, click{" "}
                        <strong>Download reports</strong> &gt;{" "}
                        <strong>Reviews</strong>.
                      </li>
                      <li>
                        Click <strong>Copy Cloud Storage URI</strong> (e.g.{" "}
                        <code className="font-mono text-[11px] bg-muted px-1 rounded">
                          gs://pubsite_prod_rev_0123456789/reviews/
                        </code>
                        ).
                      </li>
                      <li>
                        Paste into this field. Sync Cloud Storage will
                        automatically pull all historical monthly CSV review
                        reports!
                      </li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <Input
                id="storage-bucket-input"
                type="text"
                value={storageBucketInput}
                onChange={(e) => setStorageBucketInput(e.target.value)}
                placeholder="gs://pubsite_prod_rev_0123456789/reviews/"
                className="font-mono text-xs h-9 rounded-xl bg-background/80"
              />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Allows automated one-click syncing of all historical monthly
                review CSV reports directly from your Google Cloud Storage
                bucket.
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Gemini AI Engine Configuration */}
        <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-colors duration-300 overflow-hidden shadow-xs">
          <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
            <div className="shrink-0 p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <h3 className="text-sm font-bold text-foreground tracking-tight">
                Gemini AI Engine & Model Discovery
              </h3>
              <p className="text-xs text-muted-foreground">
                Configure your Google AI Studio key, discover live models, and
                select your preferred LLM.
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="gemini-api-key-input"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5 cursor-pointer"
                >
                  Gemini API Key
                </label>
                <Dialog>
                  <DialogTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2 text-[11px] text-purple-400 hover:text-purple-300 gap-1 font-medium"
                      >
                        <HelpCircle className="w-3.5 h-3.5" /> How to get API
                        Key
                      </Button>
                    }
                  />
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                        <Sliders className="w-4 h-4 text-purple-400" /> Getting
                        Your Gemini API Key
                      </DialogTitle>
                      <DialogDescription className="text-xs text-muted-foreground pt-1">
                        Follow these steps to generate a free Gemini API key:
                      </DialogDescription>
                    </DialogHeader>
                    <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
                      <li>
                        Visit{" "}
                        <a
                          href="https://aistudio.google.com/app/apikey"
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-500 underline font-medium"
                        >
                          Google AI Studio
                        </a>
                        .
                      </li>
                      <li>Sign in with your Google account.</li>
                      <li>
                        Click <strong>Create API Key</strong>.
                      </li>
                      <li>
                        Paste the key into the input field or set{" "}
                        <code className="font-mono text-[11px] bg-muted px-1 rounded">
                          GEMINI_API_KEY
                        </code>{" "}
                        in .env.local.
                      </li>
                      <li>
                        Click <strong>Fetch Available Models</strong> to
                        discover active Gemini models.
                      </li>
                    </ol>
                  </DialogContent>
                </Dialog>
              </div>

              <div className="relative">
                <Input
                  id="gemini-api-key-input"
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
                  {showApiKey ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between mt-2">
                <p className="text-[11px] text-muted-foreground">
                  Optional. Powers live AI review generation using your selected
                  Gemini model.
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
                  {isFetchingModels
                    ? "Fetching Models..."
                    : "Fetch Available Models"}
                </Button>
              </div>

              {modelFetchStatus && (
                <p className="text-[11px] text-amber-400 mt-1.5 font-medium font-mono">
                  {modelFetchStatus}
                </p>
              )}
            </div>

            {fetchedModels.length > 0 && (
              <div className="pt-1">
                <label
                  htmlFor="gemini-model-select"
                  className="text-xs font-semibold text-foreground block mb-1.5 cursor-pointer"
                >
                  Select Gemini AI Model ({fetchedModels.length} Models
                  Available)
                </label>
                <select
                  id="gemini-model-select"
                  aria-label="Select Gemini AI Model"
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
                  <CheckCircle2 className="w-3.5 h-3.5" /> Selected model will
                  be used for reply generation.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Section 3: AI System Prompt & Interactive Click-to-Insert Placeholders */}
        <SystemPromptSettingsCard
          customPromptInput={customPromptInput}
          setCustomPromptInput={setCustomPromptInput}
          savedSuccess={savedSuccess}
        />
      </form>
    </div>
  );
};
