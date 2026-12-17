// Shown after ForgotPasswordPage: tells the person to check their email.

import { Link, useNavigate } from "react-router-dom";
import { MailCheckIcon } from "../../components/login/LoginIcons.jsx";

export default function ResetLinkSentPage() {
  const navigate = useNavigate();

  return (
    <div className="login__centered">
      <div className="login-success-icon">
        <MailCheckIcon />
      </div>
      <h1 className="login__title">Ստուգեք ձեր էլ. փոստը</h1>
      <p className="login__subtitle login__subtitle--narrow">
        Եթե այս էլ. հասցեով հաշիվ գոյություն ունի, հրահանգներն արդեն ճանապարհին են։
      </p>

      <button type="button" className="login-button" onClick={() => navigate("/login")}>
        Վերադառնալ մուտքի էջ
      </button>

      <Link to="/forgot-password" className="login-link">
        Օգտագործել այլ էլ. հասցե
      </Link>
    </div>
  );
}
