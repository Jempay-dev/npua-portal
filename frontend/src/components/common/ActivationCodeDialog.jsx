// Shows a new account's one-time activation code, to pass on to the person (see rules/accounts.js).

import Dialog from "./Dialog.jsx";
import { fullName } from "../../helpers/format.js";

export default function ActivationCodeDialog({ user, onClose }) {
  return (
    <Dialog
      title="Ակտիվացման կոդ"
      onClose={onClose}
      footer={
        <button type="button" className="button button--main" onClick={onClose}>
          Լավ
        </button>
      }
    >
      <p>
        Փոխանցեք այս կոդը <strong>{fullName(user)}</strong>-ին ({user.email})։ Նա այն կմուտքագրի «Ակտիվացրեք ձեր հաշիվը»
        էջում և կստեղծի իր գաղտնաբառը։
      </p>
      <p className="dialog__code">{user.activationCode}</p>
    </Dialog>
  );
}
