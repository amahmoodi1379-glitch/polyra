import { processorPlan } from "@/server/processor-plan";
import { allowedProcessors, processorLimit } from "@/server/server-facts";

/**
 * Prints where docker-entrypoint.sh starts the app, the content load and the machine voice (src/server/processor-plan.ts):
 * `app=<list>` (empty: free) and `voice=<processor>` on stdout, and one line for the host log on stderr. Prints nothing
 * where the processors cannot be read; the start then pins nothing.
 */
const limit = processorLimit();
const allowed = allowedProcessors();
const plan = allowed ? processorPlan(limit, allowed) : null;
if (plan) {
  console.log(`app=${plan.app?.join(",") ?? ""}`);
  console.log(`voice=${plan.voice}`);
  const share = limit === null ? "no processor limit" : `a share of ${limit.toFixed(2).replace(/\.?0+$/, "")} processor`;
  const where = plan.app ? `the app and the content load on processor ${plan.app.join(",")}, ` : "the app and the content load on any, ";
  console.error(`Processors: the service has ${share} on ${allowed!.length}; ${where}the machine voice on ${plan.voice}.`);
}
