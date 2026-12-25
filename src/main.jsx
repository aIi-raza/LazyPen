import{createRoot}from"react-dom/client";
import"./styles/base.css";
import"./styles/frame.css";
import"./styles/work.css";
import"./styles/settings.css";
import"./styles/format.css";
import"./styles/setup.css";
import"./styles/insert.css";
import icons from"./text/icons.svg?raw";
import App from"./ui/App.jsx";

const holder=document.createElement("div");holder.hidden=true;holder.innerHTML=icons;document.body.prepend(holder); // icon shapes used by <Icon>
createRoot(document.getElementById("root")).render(<App/>);
