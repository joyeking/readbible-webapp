import React from 'react';

interface AppErrorBoundaryState {
  error: Error | null;
}

export class AppErrorBoundary extends React.Component<React.PropsWithChildren, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    error: null,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return { error };
  }

  handleReset = () => {
    try {
      window.localStorage.removeItem('readbible.web-state.v1');
    } catch {
      // Recovery should still reload even if storage is unavailable.
    }
    window.location.assign('/');
  };

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <main className='app-fallback' role='alert'>
        <section className='app-fallback__panel'>
          <p className='app-fallback__eyebrow'>ReadBible</p>
          <h1>The reader could not start.</h1>
          <p>
            A saved browser state caused the app to fail before the page could render. Resetting the local reading state
            keeps the Bible data intact and reopens the app at Genesis 1.
          </p>
          <pre>{this.state.error.message}</pre>
          <button type='button' onClick={this.handleReset}>
            Reset local state
          </button>
        </section>
      </main>
    );
  }
}
