import type { RouteObject } from "react-router";
import { AppLayout } from "../components/layout/AppLayout";
import { AuthLayout } from "../components/layout/AuthLayout";
import { CustomerFileLayout } from "../components/layout/CustomerFileLayout";
import { PublicOnly, RequireAuth } from "../components/layout/guards";
import { AccountPage } from "../pages/AccountPage";
import { CustomerFileDocumentsPage } from "../pages/CustomerFileDocumentsPage";
import { CustomerFilePage } from "../pages/CustomerFilePage";
import { CustomerFileProfilePage } from "../pages/CustomerFileProfilePage";
import { CustomerFileReviewPage } from "../pages/CustomerFileReviewPage";
import { ForgotPasswordPage } from "../pages/ForgotPasswordPage";
import { HomePage } from "../pages/HomePage";
import { LoginPage } from "../pages/LoginPage";
import { MfaPage } from "../pages/MfaPage";
import { ErrorPage, NotFoundPage } from "@kgpay/ui";
import { RegisterPage } from "../pages/RegisterPage";
import { ResetPasswordPage } from "../pages/ResetPasswordPage";
import { SessionsPage } from "../pages/SessionsPage";
import { VerifyContactPage } from "../pages/VerifyContactPage";

export const appRoutes: RouteObject[] = [
  {
    errorElement: <ErrorPage />,
    children: [
      {
        element: <PublicOnly />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: "/login", element: <LoginPage /> },
              { path: "/mfa", element: <MfaPage /> },
              { path: "/register", element: <RegisterPage /> },
              { path: "/verify-contact", element: <VerifyContactPage /> },
              { path: "/forgot-password", element: <ForgotPasswordPage /> },
              { path: "/reset-password", element: <ResetPasswordPage /> },
            ],
          },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/", element: <HomePage /> },
              {
                path: "/file",
                element: <CustomerFileLayout />,
                children: [
                  { index: true, element: <CustomerFilePage /> },
                  { path: "profile", element: <CustomerFileProfilePage /> },
                  { path: "documents", element: <CustomerFileDocumentsPage /> },
                  { path: "review", element: <CustomerFileReviewPage /> },
                ],
              },
              { path: "/account", element: <AccountPage /> },
              { path: "/sessions", element: <SessionsPage /> },
            ],
          },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
