import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) console.error('Unhandled UI error:', error)
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <section className="bt-empty-state" role="alert">
        <h1>Something went wrong</h1>
        <p>Refresh the page and try again. Your saved cart and account data are safe.</p>
        <button type="button" className="bt-button" onClick={() => window.location.reload()}>
          Refresh page
        </button>
      </section>
    )
  }
}
