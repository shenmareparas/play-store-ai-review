import { useState } from "react";
import {
  Sliders,
  HelpCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Cpu,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
export function GeminiSettings({
  apiKeyInput,
  setApiKeyInput,
  modelInput,
  setModelInput,
}: {
  apiKeyInput: string;
  setApiKeyInput: (value: string) => void;
  modelInput: string;
  setModelInput: (value: string) => void;
}) {
  const [showApiKey, setShowApiKey] = useState(false);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchedModels, setFetchedModels] = useState<
    { name: string; displayName: string }[]
  >([]);
  const [modelFetchStatus, setModelFetchStatus] = useState<string | null>(null);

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

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-colors duration-300 overflow-hidden shadow-xs">
      <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
        <div className="shrink-0 p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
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
                    className="h-6 px-2 text-[11px] text-primary hover:text-primary gap-1 font-medium"
                  >
                    <HelpCircle className="w-3.5 h-3.5" /> How to get API Key
                  </Button>
                }
              />
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-sm font-semibold flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-primary" /> Getting Your
                    Gemini API Key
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
                      className="text-primary underline font-medium"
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
                    Click <strong>Fetch Available Models</strong> to discover
                    active Gemini models.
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
              className="h-7 text-xs gap-1.5 font-medium border-primary/30 text-primary hover:bg-primary/10"
            >
              <Sliders className="w-3.5 h-3.5" />
              {isFetchingModels
                ? "Fetching Models..."
                : "Fetch Available Models"}
            </Button>
          </div>

          {modelFetchStatus && (
            <p className="text-[11px] text-warning mt-1.5 font-medium font-mono">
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
              Select Gemini AI Model ({fetchedModels.length} Models Available)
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
            <p className="text-[11px] text-success mt-1.5 font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Selected model will be
              used for reply generation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
