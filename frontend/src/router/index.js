import { createRouter, createWebHistory } from "vue-router";

import DashboardPage from "../pages/DashboardPage.vue";
import ModulePage from "../pages/ModulePage.vue";
import RoadmapPage from "../pages/RoadmapPage.vue";

// The workspaces carry the SQL editor, so they load only when first opened.
const LessonPage = () => import("../pages/LessonPage.vue");
const BossProblemPage = () => import("../pages/BossProblemPage.vue");

const routes = [
  {
    path: "/",
    name: "dashboard",
    component: DashboardPage,
  },
  {
    path: "/roadmap",
    name: "roadmap",
    component: RoadmapPage,
  },
  {
    path: "/roadmap/:moduleId",
    name: "roadmap-module",
    component: ModulePage,
  },
  {
    path: "/roadmap/:moduleId/lessons/:lessonId",
    name: "roadmap-lesson",
    component: LessonPage,
  },
  {
    path: "/roadmap/:moduleId/boss",
    name: "roadmap-boss",
    component: BossProblemPage,
  },
  // Old Problems links and mistyped addresses would otherwise render a blank page.
  {
    path: "/:pathMatch(.*)*",
    redirect: "/",
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
