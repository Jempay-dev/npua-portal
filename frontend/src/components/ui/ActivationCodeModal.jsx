import Modal from "./Modal.jsx";
import { fullName } from "../../utils/format.js";

/** Shows a new account's one-time activation code to pass on to the person. */
export default function ActivationCodeModal({ user, onClose }) {
  return (
    <Modal
      title="Ակտիվացման կոդ"
      onClose={onClose}
      footer={
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Լավ
        </button>
      }
    >
      <p>
        Փոխանցեք այս կոդը <strong>{fullName(user)}</strong>-ին ({user.email})։ Նա այն կմուտքագրի «Ակտիվացրեք ձեր հաշիվը» էջում
        և կստեղծի իր գաղտնաբառը։
      </p>
      <p className="activation-code">{user.activationCode}</p>
    </Modal>
  );
}

export const randomCode = () => String(Math.floor(100000 + Math.random() * 900000));
