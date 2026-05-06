import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import citiesRouter from "./cities";
import lignesRouter from "./lignes";
import contributionsRouter from "./contributions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(citiesRouter);
router.use(lignesRouter);
router.use(contributionsRouter);

export default router;
