import { ThemeToggle } from "@/components/theme-toggle";
import { useRef, useEffect, useState } from "react";
import { Sliders, ShieldCheck, Package, Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { PlayStoreConfig } from "@/types/play-store";
import { PlaySettings } from "./play-settings";
import { GeminiSettings } from "./gemini-settings";
import { SystemPromptSettings } from "./system-prompt-settings";

interface WorkspaceSettingsProps {
  config: PlayStoreConfig;
  onUpdateConfig: (newConfig: Partial<PlayStoreConfig>) => boolean;
}

export const WorkspaceSettings: React.FC<WorkspaceSettingsProps> = ({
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

  const [savedSuccess, setSavedSuccess] = useState(false);

  const savedTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(savedTimer.current), []);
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
    window.clearTimeout(savedTimer.current);
    savedTimer.current = window.setTimeout(() => setSavedSuccess(false), 3000);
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
      <section className="panel mb-5">
        <h2>Connect your workspace</h2>
        <p>
          1. Detect apps or enter a package. 2. Discover Gemini models. 3.
          Optionally add a bucket for historical reports. Save, then sync
          reviews to verify access.
        </p>
        <p>
          Prefer server environment credentials. Keys entered here are stored in
          this browser.
        </p>
        <div className="row">
          Appearance <ThemeToggle /> Reply tone{" "}
          <select
            aria-label="Reply tone"
            className="control"
            value={config.replyTone}
            onChange={(e) =>
              onUpdateConfig({
                replyTone: e.target.value as PlayStoreConfig["replyTone"],
              })
            }
          >
            {[
              "Professional",
              "Empathetic & Friendly",
              "Concise & Direct",
              "Technical Support",
            ].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </section>
      {/* Top Status & Metrics Hero Banner */}
      <div className="p-5 rounded-2xl bg-linear-to-r from-card via-card/90 to-card/70 border border-border/80 shadow-md backdrop-blur-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold tracking-tight text-foreground flex items-center gap-2">
              <Sliders className="w-4 h-4 text-primary" /> System Settings & AI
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
            className={`gap-1.5 px-3 py-1 font-medium ${hasCredentials ? "bg-success/10 text-success border-success/30" : "bg-warning/10 text-warning border-warning/30"}`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {hasCredentials
              ? "Play JSON entered"
              : "Server credentials or manual entry"}
          </Badge>

          <Badge
            variant="outline"
            className={`gap-1.5 px-3 py-1 font-medium ${hasGeminiKey ? "bg-primary/10 text-primary border-primary/30" : "bg-muted-foreground/10 text-muted-foreground border-muted-foreground/30"}`}
          >
            <Cpu className="w-3.5 h-3.5" />
            {hasGeminiKey
              ? modelInput || config.geminiModel || "Gemini key entered"
              : "Server key or fallback"}
          </Badge>

          <Badge
            variant="outline"
            className="gap-1.5 bg-primary/10 text-primary border-primary/30 px-3 py-1 font-mono text-[11px]"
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
        <PlaySettings
          {...{
            serviceAccountInput,
            setServiceAccountInput,
            packageNameInput,
            setPackageNameInput,
            storageBucketInput,
            setStorageBucketInput,
          }}
        />
        <GeminiSettings
          {...{ apiKeyInput, setApiKeyInput, modelInput, setModelInput }}
        />{" "}
        {/* Section 3: AI System Prompt & Interactive Click-to-Insert Placeholders */}
        <SystemPromptSettings
          customPromptInput={customPromptInput}
          setCustomPromptInput={setCustomPromptInput}
          savedSuccess={savedSuccess}
        />
      </form>
    </div>
  );
};
