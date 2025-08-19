import { cronJobs } from "convex/server";
import { api } from "./_generated/api";

const crons = cronJobs();

// Update crypto data every 5 minutes
crons.interval(
  "update crypto data",
  { minutes: 5 },
  api.crypto.fetchCryptoData,
  {}
);

export default crons;
