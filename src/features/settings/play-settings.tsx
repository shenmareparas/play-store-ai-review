import { useState } from "react";
import { Key, ShieldCheck, CheckCircle2, HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ServiceAccountHelp, StorageBucketHelp } from "./play-setup-help";
export function PlaySettings({
  serviceAccountInput,
  setServiceAccountInput,
  packageNameInput,
  setPackageNameInput,
  storageBucketInput,
  setStorageBucketInput,
}: {
  serviceAccountInput: string;
  setServiceAccountInput: (value: string) => void;
  packageNameInput: string;
  setPackageNameInput: (value: string) => void;
  storageBucketInput: string;
  setStorageBucketInput: (value: string) => void;
}) {
  const [isDetectingApps, setIsDetectingApps] = useState(false);
  const [detectedApps, setDetectedApps] = useState<
    { packageName: string; title?: string }[]
  >([]);
  const [detectStatus, setDetectStatus] = useState<string | null>(null);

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

  return (
    <div className="rounded-2xl border border-border/70 bg-card/70 backdrop-blur-md hover:border-border transition-colors duration-300 overflow-hidden shadow-xs">
      <div className="p-4 sm:p-5 bg-muted/30 border-b border-border/40 flex items-center gap-3.5">
        <div className="shrink-0 p-2.5 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <h3 className="text-sm font-bold text-foreground tracking-tight">
            Google Play Store & Service Account Credentials
          </h3>
          <p className="text-xs text-muted-foreground">
            Connect your Android application ID, Service Account JSON key, and
            Play Console Cloud Storage URI.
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
              <Key className="w-3.5 h-3.5 text-success" />
              Google Cloud Service Account Credentials (JSON)
            </label>
            <ServiceAccountHelp />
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
              Required for live review fetching, track patch notes, and official
              reply pushes.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDetectApps}
              disabled={isDetectingApps}
              className="h-7 text-xs gap-1.5 font-medium border-success/30 text-success hover:bg-success/10"
            >
              <Key className="w-3.5 h-3.5" />
              {isDetectingApps
                ? "Detecting Apps..."
                : "Auto-Detect Authorized Apps"}
            </Button>
          </div>

          {detectStatus && (
            <p className="text-[11px] text-warning mt-1.5 font-medium font-mono">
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
              <p className="text-[11px] text-success font-medium flex items-center gap-1">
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
              <HardDrive className="w-3.5 h-3.5 text-primary" />
              Play Console Cloud Storage Bucket URI
            </label>
            <StorageBucketHelp />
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
            Allows automated one-click syncing of all historical monthly review
            CSV reports directly from your Google Cloud Storage bucket.
          </p>
        </div>
      </div>
    </div>
  );
}
