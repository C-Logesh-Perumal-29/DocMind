interface PDFViewerProps {
  fileUrl: string;
}

export function PDFViewer({ fileUrl }: PDFViewerProps): JSX.Element {
  return <iframe title="pdf-viewer" src={fileUrl} className="h-[480px] w-full rounded border" />;
}
