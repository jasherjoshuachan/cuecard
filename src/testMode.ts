import { Platform, Settings } from 'react-native';

/**
 * True only when the iPhone UI tests (e2e-ios/) launch the app with `-cuecardUITest 1`. iOS puts launch
 * arguments in user defaults, which Settings reads. A test run then keeps its data in its own folder,
 * wiped at launch, so it never touches the real takes on a phone. Never true for a normal launch.
 */
export const uiTest = Platform.OS === 'ios' && String(Settings.get('cuecardUITest')) === '1';
