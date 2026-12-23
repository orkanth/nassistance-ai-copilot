import { Routes } from "@angular/router";
import { MainLayoutComponent } from "./layout/main-layout/main-layout.component";

export const appRoutes: Routes = [
  {
    path: "",
    component: MainLayoutComponent,
    children: [
      { path: "", redirectTo: "dashboard", pathMatch: "full" },
      {
        path: "dashboard",
        loadComponent: () =>
          import("./features/dashboard/dashboard.component").then(
            (m) => m.DashboardComponent,
          ),
      },
      {
        path: "transactions",
        loadComponent: () =>
          import("./features/transactions/transactions.component").then(
            (m) => m.TransactionsComponent,
          ),
      },
      {
        path: "accounts",
        loadComponent: () =>
          import("./features/accounts/accounts.component").then(
            (m) => m.AccountsComponent,
          ),
      },
      {
        path: "knowledge-center",
        loadComponent: () =>
          import("./features/knowledge-center/knowledge-center.component").then(
            (m) => m.KnowledgeCenterComponent,
          ),
      },
      {
        path: "ai-assistant",
        loadComponent: () =>
          import("./features/ai-assistant/ai-assistant.component").then(
            (m) => m.AiAssistantComponent,
          ),
      },
       {
        path: "settings",
        loadComponent: () =>
          import("./features/settings/settings.component").then(
            (m) => m.SettingsComponent,
          ),
      },
    ],
  },
  { path: "**", redirectTo: "dashboard" },
];
