import { connect } from "mongoose";
import app from "./app.js";

await connect(process.env.MONGODB_URI);
app.listen(3333);
