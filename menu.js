const feedback = document.querySelector('.copy-note');
const commands = document.querySelectorAll('[data-copy]');

async function copyCommand(event) {
  const button = event.currentTarget;
  const command = button.dataset.copy;
  try {
    await navigator.clipboard.writeText(command);
    feedback.textContent = command + ' copied. Paste it into Twitch chat.';
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(button);
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = 'Copy the selected text or type ' + command + ' in Twitch chat.';
  }
}
commands.forEach(button => button.addEventListener('click', copyCommand));
document.querySelectorAll('.still img').forEach(image => {
  const hideBrokenImage = () => { image.hidden = true; };
  image.addEventListener('error', hideBrokenImage);
  if (image.complete && !image.naturalWidth) hideBrokenImage();
});

