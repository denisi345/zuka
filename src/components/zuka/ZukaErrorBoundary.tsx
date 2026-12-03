import React from "react";
import { isGateOpen } from "@/lib/gatekeeper";

interface Props { name: string; gate?: string; children: React.ReactNode; }
interface State { hasError: boolean; errorMsg: string; }

export class ZukaErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) { super(props); this.state = { hasError: false, errorMsg: "" }; }
  static getDerivedStateFromError(error: Error): State { return { hasError: true, errorMsg: error?.message || "Unexpected error" }; }
  componentDidCatch(error: Error) {
    if (/dynamically imported module|Loading chunk|Importing a module script failed/i.test(error?.message || "") && !sessionStorage.getItem("zuka_reload")) { sessionStorage.setItem("zuka_reload", "1"); window.location.reload(); return; } try {
      const logs = JSON.parse(localStorage.getItem("zuka_flytrap_logs") || "[]");
      logs.unshift({ module: this.props.name, error: error?.message || "Unknown", time: new Date().toISOString() });
      localStorage.setItem("zuka_flytrap_logs", JSON.stringify(logs.slice(0, 30)));
    } catch {}
  }
  render() {
    const gateKey = this.props.gate || `${this.props.name.toLowerCase()}_enabled`;
    if (!isGateOpen(gateKey)) return null;
    if (this.state.hasError) {
      return (
        <div className="m-3 p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center justify-between gap-2">
          <span><b>{this.props.name}</b> encountered an error: {this.state.errorMsg}</span>
          <button type="button" onClick={() => this.setState({ hasError: false, errorMsg: "" })} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold shrink-0">Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}
