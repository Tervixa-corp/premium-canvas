import CanvasRoot from "./CanvasRoot";

export default function Page() {
  return (
    <>
      <CanvasRoot />
      <noscript>
        <div style={{ padding: "48px 24px", color: "#efeadf", fontFamily: "system-ui" }}>
          <h1>Tervixa Canvas</h1>
          <p>Professional website design by Hritvik, with plans from ₹4,999. Please enable JavaScript to use Canvas.</p>
        </div>
      </noscript>
    </>
  );
}
