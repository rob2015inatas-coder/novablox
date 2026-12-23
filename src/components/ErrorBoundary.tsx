/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('NovaBlox Uncaught Error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.reload();
  };

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 w-full h-full bg-[#0b0f19] text-white flex flex-col items-center justify-center p-6 text-center select-none font-sans overflow-auto">
          <div className="w-20 h-20 rounded-3xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-6 shadow-2xl shadow-amber-500/10 animate-pulse">
            <AlertTriangle className="w-10 h-10" />
          </div>

          <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white mb-2">
            NovaBlox Auto-Recovery
          </h1>
          <p className="text-sm text-slate-400 max-w-md mb-6 leading-relaxed">
            A temporary rendering glitch was safely intercepted so your game data was preserved. You can resume immediately without loss!
          </p>

          {this.state.error && (
            <div className="mb-6 max-w-md w-full p-3 rounded-2xl bg-slate-900 border border-slate-800 text-left text-xs font-mono text-rose-300 break-words overflow-auto max-h-28">
              {this.state.error.message || 'Unknown WebGL or component render glitch'}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={this.handleReset}
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm shadow-xl active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Resume Session
            </button>
            <button
              onClick={this.handleReload}
              className="px-5 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              Reload Game Engine
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
