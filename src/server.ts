
import "dotenv/config";
import app from "./app.js";

const PORT: number = Number(process.env.PORT) || 5000;

app.listen(PORT, () => {
  console.log(`EventHive server running on port ${PORT}`);
});
