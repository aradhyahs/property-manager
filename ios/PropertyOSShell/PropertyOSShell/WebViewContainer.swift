import SwiftUI
import WebKit

/// Observable state shared between the SwiftUI shell and the WKWebView it hosts.
final class WebViewModel: NSObject, ObservableObject {
    @Published var isLoading = false
    @Published var isOffline = false

    let url: URL
    fileprivate weak var webView: WKWebView?

    init(url: URL) {
        self.url = url
    }

    func reload() {
        isOffline = false
        if let webView {
            webView.load(URLRequest(url: url))
        }
    }
}

struct WebViewContainer: UIViewRepresentable {
    @ObservedObject var model: WebViewModel

    func makeCoordinator() -> Coordinator {
        Coordinator(model: model)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.uiDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        model.webView = webView
        webView.load(URLRequest(url: model.url))
        return webView
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}

    /// Surfaces loading/offline state to SwiftUI. Unlike Android's WebView,
    /// WKWebView is not blocked by Google's embedded-user-agent OAuth policy,
    /// so the Google sign-in flow is allowed to run inline with no special
    /// handling and its cookies land in the same WKWebsiteDataStore as the
    /// rest of the app.
    final class Coordinator: NSObject, WKNavigationDelegate, WKUIDelegate {
        private let model: WebViewModel

        init(model: WebViewModel) {
            self.model = model
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            DispatchQueue.main.async {
                self.model.isLoading = true
                self.model.isOffline = false
            }
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            DispatchQueue.main.async { self.model.isLoading = false }
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            handleFailure(error)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            handleFailure(error)
        }

        private func handleFailure(_ error: Error) {
            let nsError = error as NSError
            // Ignore benign cancellations (e.g. a navigation we redirected to ASWebAuthenticationSession).
            if nsError.domain == "WebKitErrorDomain" && nsError.code == 102 { return }
            DispatchQueue.main.async {
                self.model.isLoading = false
                self.model.isOffline = true
            }
        }
    }
}
