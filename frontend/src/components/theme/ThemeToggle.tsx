import { WeatherMoon24Regular, WeatherSunny24Regular } from "@fluentui/react-icons";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";

export function ThemeToggle(): JSX.Element {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const isDark = (resolvedTheme ?? theme) === "dark";
  const next = isDark ? "light" : "dark";

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
            disabled={!mounted}
            onClick={() => setTheme(next)}
          >
            {mounted && isDark ? <WeatherSunny24Regular className="h-5 w-5" /> : <WeatherMoon24Regular className="h-5 w-5" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{isDark ? "Light mode" : "Dark mode"}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
