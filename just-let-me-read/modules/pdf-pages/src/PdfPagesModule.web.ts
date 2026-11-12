import { registerWebModule, NativeModule } from 'expo';

// PdfPagesModule is not available on the web platform.
class PdfPagesModule extends NativeModule<{}> {}

export default registerWebModule(PdfPagesModule, 'PdfPagesModule');
