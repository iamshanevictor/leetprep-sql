import { createRouter, createWebHistory } from "vue-router";

import TopicsPage from "../pages/TopicsPage.vue";

// The workspaces carry the SQL editor, so they load only when first opened.
const LessonPage = () => import("../pages/LessonPage.vue");
const BossProblemPage = () => import("../pages/BossProblemPage.vue");

const routes = [
  {
    path: "/",
    name: "topics",
    component: TopicsPage,
  },
  {
    path: "/roadmap",
    redirect: "/",
  },
  {
    path: "/roadmap/:moduleId",
    name: "roadmap-module",
    component: TopicsPage,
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
