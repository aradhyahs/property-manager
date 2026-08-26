import SwiftUI

struct ContentView: View {
    @StateObject private var model = WebViewModel(url: AppConfig.homeURL)

    var body: some View {
        ZStack {
            Color(red: 0x0B / 255, green: 0x0F / 255, blue: 0x19 / 255)
                .ignoresSafeArea()

            if model.isOffline {
                OfflineView { model.reload() }
            } else {
                WebViewContainer(model: model)
                    .ignoresSafeArea(edges: .bottom)
            }

            if model.isLoading {
                ProgressView()
                    .progressViewStyle(.linear)
                    .tint(.white)
                    .frame(maxHeight: .infinity, alignment: .top)
            }
        }
    }
}

struct OfflineView: View {
    let retry: () -> Void

    var body: some View {
        VStack(spacing: 12) {
            Text("You're offline")
                .font(.title2.bold())
                .foregroundColor(.white)
            Text("Check your connection and try again.")
                .font(.subheadline)
                .foregroundColor(.gray)
            Button("Retry", action: retry)
                .buttonStyle(.borderedProminent)
                .padding(.top, 8)
        }
        .padding()
    }
}
