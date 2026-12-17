// The "Վերադառնալ մուտքի էջ" link at the bottom of the login pages.

import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "./LoginIcons.jsx";

export default function BackToSignInLink() {
  return (
    <Link to="/login" className="login-back-link">
      <ArrowLeftIcon />
      Վերադառնալ մուտքի էջ
    </Link>
  );
}
