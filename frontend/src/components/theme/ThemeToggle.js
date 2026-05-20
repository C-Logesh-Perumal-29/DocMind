import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { WeatherMoon24Regular, WeatherSunny24Regular } from "@fluentui/react-icons";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
export function ThemeToggle() {
    const { theme, setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    const isDark = (resolvedTheme ?? theme) === "dark";
    const next = isDark ? "light" : "dark";
    return (_jsx(TooltipProvider, { delayDuration: 200, children: _jsxs(Tooltip, { children: [_jsx(TooltipTrigger, { asChild: true, children: _jsx(Button, { type: "button", variant: "outline", size: "icon", "aria-label": isDark ? "Switch to light theme" : "Switch to dark theme", disabled: !mounted, onClick: () => setTheme(next), children: mounted && isDark ? _jsx(WeatherSunny24Regular, { className: "h-5 w-5" }) : _jsx(WeatherMoon24Regular, { className: "h-5 w-5" }) }) }), _jsx(TooltipContent, { side: "bottom", children: isDark ? "Light mode" : "Dark mode" })] }) }));
}
