import { jsx as _jsx } from "react/jsx-runtime";
export function PDFViewer({ fileUrl }) {
    return _jsx("iframe", { title: "pdf-viewer", src: fileUrl, className: "h-[480px] w-full rounded border" });
}
