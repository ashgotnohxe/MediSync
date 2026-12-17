import { Component } from "react";

/**
 * Catches unexpected rendering or lazy-loading errors inside child routes
 * and renders a recoverable fallback UI instead of crashing the whole app.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected error occurred.",
    };
  }

  componentDidCatch(error, info) {
    if (typeof this.props.onError === "function") {
      this.props.onError(error, info);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, message: "" });
    if (typeof this.props.onReset === "function") {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div className="empty-state" role="alert" style={{ margin: "24px auto", maxWidth: 640 }}>
          <h3 style={{ marginBottom: 8 }}>Something went wrong</h3>
          <p style={{ marginBottom: 16 }}>{this.state.message}</p>
          <button type="button" className="emg3-btn" onClick={this.handleReset}>
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
