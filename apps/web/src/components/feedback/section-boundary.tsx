"use client";

import { Component, createRef, type ReactNode } from "react";

import { ErrorState } from "@/components/feedback/error-state";
import { asAppError, reportError } from "@/lib/errors";

type SectionBoundaryProps = {
  title: string;
  description: string;
  retryLabel: string;
  referenceTemplate: string;
  children: ReactNode;
};

type SectionBoundaryState = { error: unknown; failed: boolean };

const FOCUSABLE =
  "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

const CLEAR: SectionBoundaryState = { error: null, failed: false };

export class SectionBoundary extends Component<
  SectionBoundaryProps,
  SectionBoundaryState
> {
  override state = CLEAR;

  static getDerivedStateFromError(error: unknown): SectionBoundaryState {
    return { error, failed: true };
  }

  override componentDidCatch(error: unknown) {
    reportError(error);
  }

  part = createRef<HTMLDivElement>();
  refocus = false;

  override componentDidUpdate() {
    if (!this.refocus || this.state.failed) return;
    this.refocus = false;
    const part = this.part.current;
    (part?.querySelector<HTMLElement>(FOCUSABLE) ?? part)?.focus();
  }

  reset = () => {
    this.refocus = true;
    this.setState(CLEAR);
  };

  override render() {
    if (!this.state.failed) {
      return (
        <div ref={this.part} tabIndex={-1} className="outline-none">
          {this.props.children}
        </div>
      );
    }
    const { traceId } = asAppError(this.state.error);
    const { title, description, retryLabel, referenceTemplate } = this.props;
    return (
      <ErrorState
        title={title}
        description={description}
        retryLabel={retryLabel}
        onRetry={this.reset}
        traceId={
          traceId ? referenceTemplate.replace("{traceId}", traceId) : undefined
        }
      />
    );
  }
}
// The SectionBoundary: turns one part's rendering failure into the in-card error state, reported once; Retry renders it again.
