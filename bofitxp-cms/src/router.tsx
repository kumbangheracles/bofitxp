import { createBrowserRouter } from "react-router";
import AppLayout from "@/components/layouts/AppLayout";
import GuestOnly from "@/guards/GuestOnly";
import RequireAdmin from "@/guards/RequireAdmin";
import AuthLayout from "@/pages/AuthLayout";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Activation from "@/pages/Activation";
import Placeholder from "@/pages/Placeholder";
import UserIndex from "./pages/users";
import FaqIndex from "./pages/faq";
import SubscribedUserIndex from "./pages/subscriptions";

export const router = createBrowserRouter([
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: "/login", element: <Login /> },
          { path: "/register", element: <Register /> },
          { path: "/activation", element: <Activation /> },
        ],
      },
    ],
  },
  {
    element: <RequireAdmin />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: "/", element: <Placeholder title="Dashboards" /> },
          // { path: "/product", element: <Placeholder title="Products" /> },
          { path: "/users", element: <UserIndex /> },
          { path: "/subscribed-users", element: <SubscribedUserIndex /> },
          { path: "/faq", element: <FaqIndex /> },
          // { path: "/customers", element: <Placeholder title="Customers" /> },
        ],
      },
    ],
  },
  { path: "*", element: <div className="p-8">Page not found</div> },
]);
