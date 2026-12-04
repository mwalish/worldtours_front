import React from 'react';

// Shows the error instead of a blank page.
export default class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('UI crash:', error, info?.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="container-page py-16">
        <div className="card mx-auto max-w-xl p-8 text-center">
          <h1 className="text-2xl font-bold">Something broke on this page</h1>
          <p className="mt-2 text-sm text-ink-500">{String(this.state.error?.message ?? this.state.error)}</p>
          <button className="btn-primary mt-5" onClick={() => { this.setState({ error: null }); window.location.assign('/'); }}>Back to home</button>
        </div>
      </div>
    );
  }
}
