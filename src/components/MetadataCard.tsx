import React from "react";
import { Smartphone, Globe, Cpu, Layers, HardDrive } from "lucide-react";
import { DeviceMetadata } from "@/types/playstore";
import { Badge } from "@/components/ui/badge";
import { getReadableLanguageName } from "@/lib/languageUtils";

interface MetadataCardProps {
  metadata: DeviceMetadata;
  className?: string;
}

export const MetadataCard: React.FC<MetadataCardProps> = ({ metadata, className = "" }) => {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {/* Device Name */}
      <Badge variant="secondary" className="gap-1.5 font-normal text-xs py-1 px-2.5">
        <Smartphone className="w-3 h-3 text-muted-foreground" />
        <span className="font-medium text-foreground">{metadata.deviceName}</span>
      </Badge>

      {/* App Version */}
      <Badge variant="outline" className="gap-1.5 font-mono text-[11px] py-1 px-2.5">
        <Layers className="w-3 h-3 text-muted-foreground" />
        v{metadata.appVersionName} ({metadata.appVersionCode})
      </Badge>

      {/* Android OS */}
      <Badge variant="outline" className="gap-1.5 font-mono text-[11px] py-1 px-2.5">
        <Cpu className="w-3 h-3 text-muted-foreground" />
        {metadata.androidVersion}
      </Badge>

      {/* Language */}
      <Badge variant="outline" className="gap-1.5 text-xs py-1 px-2.5">
        <Globe className="w-3 h-3 text-muted-foreground" />
        {getReadableLanguageName(metadata.deviceLanguage)}
      </Badge>

      {/* RAM */}
      {metadata.ramMb && (
        <Badge variant="outline" className="gap-1.5 text-xs py-1 px-2.5">
          <HardDrive className="w-3 h-3 text-muted-foreground" />
          {(metadata.ramMb / 1024).toFixed(0)}GB RAM
        </Badge>
      )}
    </div>
  );
};
