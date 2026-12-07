import express from "express";
import {
  loginUser,
  verifyUser,
  myprofile,
  getAllUser,
  getUser,
  updateName,
} from "../controller/user.js";
import { auth } from "../middleware/auth.js";

const router = express.Router();

router.post("/login", loginUser);
router.post("/verify", verifyUser);
router.get("/me", auth, myprofile);
router.get("/user/all", auth, getAllUser);
router.get("/user/:id", getUser);
router.post("/user/update", auth, updateName);

export default router;
