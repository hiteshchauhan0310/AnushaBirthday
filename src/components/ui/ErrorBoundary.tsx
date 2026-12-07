import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Rendered instead of the failed subtree. */
  fallback?: ReactNode
  label?: string
}

/** Keeps one broken scene (e.g. a WebGL context loss) from taking the whole film down. */
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown, info?: { componentStack?: string | null }) {
    if (info?.componentStack) console.error(`[${this.props.label}] stack:`, info.componentStack.trim().split(/\r?\n/).slice(0, 8).join(' | '))
    console.error(`[${this.props.label ?? 'scene'}]`, error)
  }
  render() {
    if (this.state.failed) {
      return (
        this.props.fallback ?? (
          <div className="boundary" role="alert">
            <p>This part of the film could not load.</p>
            <button className="btn btn-ghost" onClick={() => this.setState({ failed: false })}>
              Try again
            </button>
          </div>
        )
      )
    }
    return this.props.children
  }
}
