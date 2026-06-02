import Simulator from "@/components/Simulator";

export const metadata = {
  title: "Interactive Smart Simulator",
  description:
    "Try the Lumiere lighting system live. Toggle power, pick presets, and drag the RGB wheel to paint a virtual home in 16 million colors.",
};

export default function SimulatorPage() {
  return <Simulator />;
}
