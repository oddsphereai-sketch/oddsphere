import {notFound} from "next/navigation";
import {HomePageContent} from "@/app/components/HomePageContent";
import MarketingReaderPreview from "./MarketingReaderPreview";
export const metadata={title:"OddSphere · Homepage reader preview",robots:{index:false,follow:false}};
export default function ReaderHomepagePreview(){
 if(process.env.NODE_ENV!=="development")notFound();
 return <HomePageContent developmentPreview={<MarketingReaderPreview/>}/>;
}
