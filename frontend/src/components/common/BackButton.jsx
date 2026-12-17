// The "Հետ" (back) button above a page.
//   to: always go to this page (e.g. from one ամբիոն back to the list of ամբիոններ).
//   without `to`: go back to wherever the user came from. If the page was opened directly
//     (a pasted link, a new tab), go to the home page instead of leaving the site.
//   askFirst: a question to confirm before leaving (e.g. "there are unsaved changes").

import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftIcon } from "./Icons.jsx";

export default function BackButton({ to, askFirst }) {
  const navigate = useNavigate();
  const location = useLocation();

  const goBack = () => {
    if (askFirst && !confirm(askFirst)) return;
    if (to) return navigate(to);
    // Opened directly (a pasted link, a new tab): there is no earlier page inside the site.
    const cameFromThisSite = location.key !== "default";
    navigate(cameFromThisSite ? -1 : "/");
  };

  return (
    <button type="button" className="link-button back-button" onClick={goBack}>
      <ArrowLeftIcon size={16} /> Հետ
    </button>
  );
}
