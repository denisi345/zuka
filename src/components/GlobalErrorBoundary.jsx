import React from 'react';
class GlobalErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { hasError: false }; }
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(err) { console.error("ZUKA Guard:", err); }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 text-center">
          <div className="bg-white p-6 rounded-2xl shadow max-w-sm w-full">
            <h2 className="font-bold text-lg mb-2">Kuna hitilafu ndogo</h2>
            <button onClick={() => window.location.reload()} className="w-full bg-blue-600 text-white py-2 rounded-xl">Jaribu Tena</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
export default GlobalErrorBoundary;
