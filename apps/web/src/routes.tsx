import type { RouteObject } from 'react-router';
import { Layout } from './shared/Layout';
import { NotFound, RouteError } from './shared/errors';
import { HomePage } from './storefront/HomePage';

/** Seller and back-office pages are loaded on demand with `lazy`. */
export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];
