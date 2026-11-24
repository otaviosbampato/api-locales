import { connect } from "mongoose";
import app from "./app.js";
const PORT = process.env.PORT || 3333;
await connect(process.env.MONGODB_URI);
app.listen(PORT, () => {
    console.log(`server running on port ${PORT}!`);
});
//# sourceMappingURL=server.js.map