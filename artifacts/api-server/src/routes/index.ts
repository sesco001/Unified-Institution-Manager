import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import institutionsRouter from "./institutions";
import usersRouter from "./users";
import schoolRouter from "./school";
import hospitalRouter from "./hospital";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(institutionsRouter);
router.use(usersRouter);
router.use(schoolRouter);
router.use(hospitalRouter);
router.use(dashboardRouter);

export default router;
