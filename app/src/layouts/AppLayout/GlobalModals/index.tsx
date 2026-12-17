import { getActiveModals } from "store/slices/global/modals/selectors";
import { AuthModal } from "features/onboarding/screens/auth/modals/AuthModal/AuthModal";
import RQAuthModal from "components/authentication/AuthModal";
import { useDispatch, useSelector } from "react-redux";
import { globalActions } from "store/slices/global/slice";
import { useIsBrowserStackIntegrationOn } from "hooks/useIsBrowserStackIntegrationOn";
import { isExtensionPage } from "utils/AppUtils";

export const GlobalModals = () => {
  const dispatch = useDispatch();
  const activeModals = useSelector(getActiveModals);
  const isBrowserstackIntegrationOn = useIsBrowserStackIntegrationOn();
  const isExtension = isExtensionPage();

  const toggleAuthModal = () => {
    dispatch(globalActions.toggleActiveModal({ modalName: "authModal" }));
  };

  return (
    <>
      {!isExtension && activeModals.authModal.isActive ? (
        <>
          {isBrowserstackIntegrationOn ? (
            <AuthModal
              isOpen={activeModals.authModal.isActive}
              authMode={activeModals.authModal.props.authMode}
              eventSource={activeModals.authModal.props.eventSource}
              closable={activeModals.authModal.props.closable}
              redirectURL={activeModals.authModal.props.redirectURL}
              {...activeModals.authModal.props}
            />
          ) : (
            <RQAuthModal
              isOpen={activeModals.authModal.isActive}
              toggle={() => toggleAuthModal()}
              {...activeModals.authModal.props}
            />
          )}
        </>
      ) : null}
    </>
  );
};
