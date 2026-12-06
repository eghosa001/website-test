import Dashboard from "../../app/dashboard";
import { dateKey } from "../../packages/football-core/model";
import { demoFeed } from "../../packages/data-providers/demo";
export const dynamic="force-static";
export default function PreviewPage(){
  const now=new Date();
  return <Dashboard initial={demoFeed(dateKey(now),now)} today={dateKey(now)} staticPreview/>;
}
