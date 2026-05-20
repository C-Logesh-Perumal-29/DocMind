import { useEffect, useState } from "react";
export function useSSE(url) {
    const [value, setValue] = useState("");
    useEffect(() => {
        const eventSource = new EventSource(url);
        eventSource.onmessage = (event) => setValue((prev) => `${prev}${event.data}`);
        eventSource.onerror = () => eventSource.close();
        return () => eventSource.close();
    }, [url]);
    return value;
}
