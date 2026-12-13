/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./components/layout/AppLayout";
import { OverlayEventPage } from "./components/overlays/OverlayEventPage";
import { StreamWorkspaceProvider } from "./context/StreamWorkspaceContext";
import { DashboardPage } from "./pages/DashboardPage";
import { EventsPage } from "./pages/EventsPage";
import { OverlayInstancesPage } from "./pages/OverlayInstancesPage";
import { OverlayLibraryPage } from "./pages/OverlayLibraryPage";
import { OverlayRendererPage } from "./pages/OverlayRendererPage";
import { RunningTextPage } from "./pages/overlays/RunningTextPage";
import { VerticalTextCarouselPage } from "./pages/overlays/VerticalTextCarouselPage";
import { PreviewPage } from "./pages/PreviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SongRequestOverlayPage } from "./pages/SongRequestOverlayPage";
import { SongRequestPage } from "./pages/SongRequestPage";
import { StylesPage } from "./pages/StylesPage";
import { UnifiedOverlayPage } from "./pages/UnifiedOverlayPage";

export default function App() {
  return (
    <StreamWorkspaceProvider>
      <BrowserRouter>
        <Routes>
          {/* Standalone Browser Source Routes (No Dashboard, Sidebar, Header, or Editor UI) */}
          <Route
            path="/overlay"
            element={<UnifiedOverlayPage mode="all" />}
          />
          <Route
            path="/overlay/alert"
            element={<UnifiedOverlayPage mode="alert" />}
          />
          <Route
            path="/overlay/chat"
            element={<UnifiedOverlayPage mode="chat" />}
          />
          <Route
            path="/overlay/follow/:id"
            element={<OverlayRendererPage type="follow" />}
          />
          <Route
            path="/overlay/comment/:id"
            element={<OverlayRendererPage type="comment" />}
          />
          <Route
            path="/overlay/gift/:id"
            element={<OverlayRendererPage type="gift" />}
          />
          <Route
            path="/overlay/like/:id"
            element={<OverlayRendererPage type="like" />}
          />
          <Route
            path="/overlay/share/:id"
            element={<OverlayRendererPage type="share" />}
          />
          <Route
            path="/overlay/subscribe/:id"
            element={<OverlayRendererPage type="subscribe" />}
          />
          <Route
            path="/overlay/running-text/:id"
            element={<OverlayRendererPage type="running-text" />}
          />
          <Route
            path="/overlay/vertical-text-carousel/:id"
            element={<OverlayRendererPage type="vertical-text-carousel" />}
          />
          <Route
            path="/overlay/vertical-carousel/:id"
            element={<OverlayRendererPage type="vertical-text-carousel" />}
          />
          <Route
            path="/overlay/song-now-playing"
            element={<SongRequestOverlayPage type="song-now-playing" />}
          />
          <Route
            path="/overlay/song-now-playing/:id"
            element={<SongRequestOverlayPage type="song-now-playing" />}
          />
          <Route
            path="/overlay/song-queue"
            element={<SongRequestOverlayPage type="song-queue" />}
          />
          <Route
            path="/overlay/song-queue/:id"
            element={<SongRequestOverlayPage type="song-queue" />}
          />
          <Route
            path="/overlay/song-request/playlist"
            element={<SongRequestOverlayPage type="song-playlist" />}
          />
          <Route
            path="/overlay/song-request/playlist/:id"
            element={<SongRequestOverlayPage type="song-playlist" />}
          />

          {/* Main Dashboard Layout Routes */}
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />

            <Route
              path="/overlays"
              element={<Navigate to="/overlays/library" replace />}
            />
            <Route
              path="/overlays/library"
              element={<OverlayLibraryPage />}
            />
            <Route
              path="/overlays/instances"
              element={<OverlayInstancesPage />}
            />
            <Route
              path="/overlays/vertical-text-carousel"
              element={<VerticalTextCarouselPage />}
            />
            <Route
              path="/overlays/running-text"
              element={<RunningTextPage />}
            />
            <Route
              path="/overlays/alerts/follow"
              element={<OverlayEventPage eventType="follow" />}
            />
            <Route
              path="/overlays/alerts/comment"
              element={<OverlayEventPage eventType="comment" />}
            />
            <Route
              path="/overlays/alerts/gift"
              element={<OverlayEventPage eventType="gift" />}
            />
            <Route
              path="/overlays/alerts/like"
              element={<OverlayEventPage eventType="like" />}
            />
            <Route
              path="/overlays/alerts/share"
              element={<OverlayEventPage eventType="share" />}
            />
            <Route
              path="/overlays/alerts/subscribe"
              element={<OverlayEventPage eventType="subscribe" />}
            />

            <Route path="/styles" element={<StylesPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/song-request" element={<SongRequestPage />} />
            <Route path="/preview" element={<PreviewPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </StreamWorkspaceProvider>
  );
}
