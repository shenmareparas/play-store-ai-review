import { Button } from "@/components/ui/button";
import { Key, HelpCircle, HardDrive } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
export function ServiceAccountHelp() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[11px] text-primary hover:text-primary gap-1 font-medium"
          >
            <HelpCircle className="w-3.5 h-3.5" /> How to get JSON
          </Button>
        }
      />
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <Key className="w-4 h-4 text-success" /> Getting Google Play Service
            Account JSON
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1">
            Follow these steps to generate Service Account credentials for
            fetching live reviews and pushing developer responses:
          </DialogDescription>
        </DialogHeader>
        <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
          <li>
            Go to{" "}
            <a
              href="https://console.cloud.google.com/"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline font-medium"
            >
              Google Cloud Console
            </a>{" "}
            and select your project.
          </li>
          <li>
            Enable <strong>Google Play Android Developer API</strong> under{" "}
            <em>APIs & Services &gt; Library</em>.
          </li>
          <li>
            Go to <em>APIs & Services &gt; Credentials</em>, click{" "}
            <strong>Create Credentials &gt; Service Account</strong>.
          </li>
          <li>
            Under the service account&apos;s <strong>Keys</strong> tab, click{" "}
            <strong>Add Key &gt; Create new key (JSON)</strong> and download the
            file.
          </li>
          <li>
            In{" "}
            <a
              href="https://play.google.com/console"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline font-medium"
            >
              Google Play Console
            </a>{" "}
            under <strong>Users & permissions</strong>, invite the service
            account email with <strong>Reply to reviews</strong> permission.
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
  );
}
export function StorageBucketHelp() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[11px] text-primary hover:text-primary gap-1 font-medium"
          >
            <HelpCircle className="w-3.5 h-3.5" /> How to get URI
          </Button>
        }
      />
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-sm font-semibold flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-primary" /> Copying Play Console
            Storage URI
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1">
            Google Play Console automatically exports reports into a Cloud
            Storage bucket:
          </DialogDescription>
        </DialogHeader>
        <ol className="list-decimal list-inside space-y-2 text-xs text-muted-foreground pt-2 leading-relaxed">
          <li>
            Go to{" "}
            <a
              href="https://play.google.com/console"
              target="_blank"
              rel="noreferrer"
              className="text-primary underline font-medium"
            >
              Google Play Console
            </a>{" "}
            and select your app.
          </li>
          <li>
            In the left sidebar, click <strong>Download reports</strong> &gt;{" "}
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
            Paste into this field. Sync Cloud Storage will automatically pull
            all historical monthly CSV review reports!
          </li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
