import { Link } from "react-router-dom";
import { ArrowLeftIcon } from "./LoginIcons.jsx";

export default function BackToSignInLink() {
  return (
    <Link to="/login" className="back-link">
      <ArrowLeftIcon />
      Վերադառնալ մուտքի էջ
    </Link>
  );
}
