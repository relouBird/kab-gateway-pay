import { createBrowserRouter, Navigate } from "react-router";
import { ActiveCatalogPage } from "../features/catalog/ActiveCatalogPage";
import { ApprovalsPage } from "../features/catalog/ApprovalsPage";
import { DraftEditorPage } from "../features/catalog/DraftEditorPage";
import { DraftsPage } from "../features/catalog/DraftsPage";
import { HistoryPage } from "../features/catalog/HistoryPage";
import { MediaPage } from "../features/catalog/MediaPage";
import {
  VersionDetailPage,
  VersionsPage,
} from "../features/catalog/VersionsPages";
import { AuthLayout } from "../components/layout/AuthLayout";
import { StaffLayout } from "../components/layout/StaffLayout";
import {
  PublicOnly,
  RequireAdmin,
  RequireStaff,
} from "../components/layout/guards";
import { AdminPage } from "../features/admin/AdminFeature";
import { CustomerCatalogPage } from "../features/customers/CustomerCatalogPage";
import { CustomerFileReviewPage } from "../features/customers/CustomerFileReviewPage";
import { CustomerFilesPage } from "../features/customers/CustomerFilesPage";
import { AccessDeniedPage } from "../pages/AccessDeniedPage";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage";
import { InvitationPage } from "../pages/auth/InvitationPage";
import { LoginPage } from "../pages/auth/LoginPage";
import { MfaPage } from "../pages/auth/MfaPage";
import { ErrorPage, NotFoundPage } from "@kgpay/ui";
import { StaffHomePage } from "../pages/StaffHomePage";
import { StaffSessionsPage } from "../pages/StaffSessionsPage";

export const appRoutes = createBrowserRouter([
  {
    errorElement: <ErrorPage />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          {
            element: <PublicOnly />,
            children: [
              { path: "/login", element: <LoginPage /> },
              { path: "/mfa", element: <MfaPage /> },
              { path: "/accept-invitation", element: <InvitationPage /> },
              { path: "/forgot-password", element: <ForgotPasswordPage /> },
            ],
          },
          { path: "/access-denied", element: <AccessDeniedPage /> },
        ],
      },
      {
        element: <RequireStaff />,
        children: [
          {
            element: <StaffLayout />,
            children: [
              { path: "/", element: <StaffHomePage /> },
              { path: "/my-sessions", element: <StaffSessionsPage /> },
              { path: "/customers/files", element: <CustomerFilesPage /> },
              {
                path: "/customers/files/:fileId",
                element: <CustomerFileReviewPage />,
              },
              { path: "/customers/catalogs", element: <CustomerCatalogPage /> },
              {
                path: "/catalog/partners",
                element: <Navigate to="/catalog/partners/active" replace />,
              },
              {
                path: "/catalog/partners/active",
                element: <ActiveCatalogPage />,
              },
              {
                path: "/catalog/partners/versions",
                element: <VersionsPage />,
              },
              {
                path: "/catalog/partners/versions/:version",
                element: <VersionDetailPage />,
              },
              { path: "/catalog/partners/drafts", element: <DraftsPage /> },
              {
                path: "/catalog/partners/drafts/:id",
                element: <DraftEditorPage />,
              },
              {
                path: "/catalog/partners/approvals",
                element: <ApprovalsPage />,
              },
              { path: "/catalog/partners/history", element: <HistoryPage /> },
              { path: "/catalog/partners/media", element: <MediaPage /> },
            ],
          },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [
          {
            element: <StaffLayout />,
            children: [{ path: "/admin", element: <AdminPage /> }],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
